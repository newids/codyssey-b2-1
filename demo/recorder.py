"""시나리오를 실제 budget_app 으로 실행하며, 어떤 함수가 언제 파일을 어떻게 바꿨는지 기록한다.

앱 코드는 고치지 않는다. sys.setprofile 로 관심 있는 함수의 반환과 os.replace 직전·직후를 잡아
그 순간의 데이터 폴더를 읽어 둔다. 화면에 나오는 출력과 파일 내용은 모두 이 실행의 결과다.
"""

from __future__ import annotations

import builtins
import contextlib
import json
import os
import re
import shutil
import sys
import tempfile
from dataclasses import dataclass, field
from pathlib import Path
from types import FrameType
from typing import Any, Iterator
from unittest import mock

from budget_app.cli import main

from .scenario import DATA_DIR, ROOT, Command

PACKAGE = str(ROOT / "budget_app") + os.sep
TRANSACTIONS = "transactions.jsonl"
META = "meta.jsonl"
# 실행할 때마다 달라지는 값. 결과가 항상 같도록 문서를 쓸 때 측정한 값으로 고정한다.
BACKUP_STAMP = "20261028-161808"
ELAPSED = "0.18ms"

State = dict[str, Any]
Event = dict[str, Any]


@dataclass
class Run:
    """명령 하나의 실행 기록. chunks 는 (stdout|stderr|input, 글) 순서 그대로다."""

    command: Command
    code: int = 0
    chunks: list[tuple[str, str]] = field(default_factory=list)
    events: list[Event] = field(default_factory=list)

    @property
    def output(self) -> str:
        return "".join(text for _, text in self.chunks).rstrip("\n")


def stabilize(text: str) -> str:
    text = re.sub(r"\d{8}-\d{6}", BACKUP_STAMP, text)
    return re.sub(r"\d+\.\d+ms", ELAPSED, text)


class _Stream:
    def __init__(self, run: Run, name: str) -> None:
        self._run, self._name = run, name

    def write(self, text: str) -> int:
        if text:
            self._run.chunks.append((self._name, stabilize(text)))
        return len(text)

    def flush(self) -> None:
        """버퍼가 없으므로 할 일이 없다."""


def _read_lines(path: Path) -> list[dict[str, Any]]:
    if not path.exists():
        return []
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line]


def _rows(path: Path) -> list[list[Any]]:
    return [
        [r["id"], r["date"], r["type"], r["category"], r["amount"], r["memo"], ",".join(r["tags"])]
        for r in _read_lines(path)
    ]


def snapshot(root: Path) -> State:
    """데이터 폴더의 지금 모습."""
    csv_files = sorted(root.glob("*.csv"))
    return {
        "files": sum(1 for _ in root.glob("*.jsonl")),
        "tx": _rows(root / TRANSACTIONS),
        "cats": [r["name"] for r in _read_lines(root / "categories.jsonl")],
        "budgets": [[r["month"], r["amount"]] for r in _read_lines(root / "budgets.jsonl")],
        "rules": [
            [r["id"], r["day"], r["category"], r["amount"], r["memo"]]
            for r in _read_lines(root / "recurring.jsonl")
        ],
        "meta": {r["key"]: r["value"] for r in _read_lines(root / META)},
        "csv": [csv_files[0].name, _count_records(csv_files[0])] if csv_files else None,
        "backups": sum(1 for _ in root.glob("backups/*")),
    }


def _count_records(path: Path) -> int:
    return len(path.read_text(encoding="utf-8").splitlines()) - 1


class _Tracer:
    """함수 반환을 사건(event)으로 바꾼다. 읽은 거래 id 는 다음 사건까지 모아 둔다."""

    def __init__(self, run: Run, root: Path) -> None:
        self._run, self._root = run, root
        self._read: list[str] = []

    def add(self, op: str, **data: Any) -> None:
        event = {"op": op, "state": snapshot(self._root), "shown": len(self._run.chunks), **data}
        self._run.events.append(event)

    def flush_read(self, **data: Any) -> None:
        if self._read:
            ids, self._read = self._read, []
            self.add("scan", ids=ids, **data)

    def __call__(self, frame: FrameType, event: str, arg: Any) -> None:
        code = frame.f_code
        if not code.co_filename.startswith(PACKAGE):
            return
        where = f"{Path(code.co_filename).stem}.{code.co_name}"
        if event in ("c_call", "c_return") and arg is os.replace:
            self._on_replace(event, frame.f_locals)
        elif event == "call" and where in ("repository.rewrite", "stores.remove", "stores.rules"):
            self.flush_read()
        elif event == "return":
            self._on_return(where, frame.f_locals, arg)

    def _on_replace(self, event: str, scope: dict[str, Any]) -> None:
        name = scope["path"].name
        if name == META:
            return  # 번호 예약은 SequenceStore.set 의 반환에서 다룬다
        if name.endswith(".csv"):
            self.flush_read()
        self._read = []  # 다시 쓰느라 읽은 줄은 따로 보여 주지 않는다
        if event == "c_return":
            self.add("replace", file=name)
        elif name == TRANSACTIONS:
            self.add("tmp", file=name, tmp=_rows(scope["temp_path"]))
        else:
            self.add("tmp", file=name, tmp=None)

    def _on_return(self, where: str, scope: dict[str, Any], arg: Any) -> None:
        if where == "repository.iter_all" and arg is not None:
            self._read.append(arg.id)
        elif where == "app._initialize_storage" and arg:
            self._run.events.clear()  # 초기화 중에 쓴 파일은 init 하나로 묶는다
            self.add("init")
        elif where == "commands.cmd_category_list":
            self.add("cats")
        elif where == "repository.find_by_id":
            self.flush_read(hits=[arg.id] if arg else [], find=scope["tx_id"])
        elif where in ("services.list_recent", "services.search") and arg is not None:
            self._on_results(where, [tx.id for tx in arg])
        elif where == "services.summarize" and arg is not None:
            self.flush_read()
            self.add("sum", sum=_summary(arg))
        elif where == "stores.set":
            self.add("reserve", key=scope["key"], value=scope["value"])
        elif where == "storage.append_jsonl" and arg:
            self.add("append", file=scope["path"].name, count=arg)
        elif where == "csv_io._stored_key_counts":
            self.flush_read()
        elif where == "csv_io._classify_rows" and arg is not None:
            counts = [len(arg.valid), len(arg.invalid), len(arg.duplicates)]
            self.add("classify", rows=counts, source=scope["source"].name)
        elif where == "backup.create_backup" and arg:
            self.add("backup")

    def _on_results(self, where: str, hits: list[str]) -> None:
        if self._read:
            self.flush_read(hits=hits)
        elif where == "services.search":
            self.add("filter", hits=hits)

    def finish(self) -> None:
        self.flush_read()
        self.add("out")


def _summary(result: Any) -> dict[str, Any]:
    return {
        "month": result.month,
        "count": result.count,
        "income": result.total_income,
        "expense": result.total_expense,
        "budget": result.budget,
        "top": [list(item) for item in result.top_expenses],
    }


def _run_app(run: Run, root: Path) -> None:
    answers: Iterator[str] = iter(run.command.inputs)
    tracer = _Tracer(run, root)

    def typed_input(prompt: str = "") -> str:
        try:
            answer = next(answers)
        except StopIteration:
            raise EOFError from None
        asked_before = any(e["op"] == "ask" and e["label"] == prompt for e in run.events)
        run.chunks.append(("stdout", prompt))
        run.chunks.append(("input", answer + "\n"))
        tracer.add("ask", label=prompt, value=answer, again=asked_before)
        return answer

    out, err = _Stream(run, "stdout"), _Stream(run, "stderr")
    with (
        mock.patch.object(builtins, "input", typed_input),
        contextlib.redirect_stdout(out),  # type: ignore[type-var]
        contextlib.redirect_stderr(err),  # type: ignore[type-var]
    ):
        sys.setprofile(tracer)
        try:
            run.code = main(["--data-dir", DATA_DIR, *run.command.argv[1:]])
        except SystemExit as signal:
            run.code = int(signal.code or 0)
        finally:
            sys.setprofile(None)
    tracer.finish()


def _run_shell(run: Run, root: Path) -> None:
    """시나리오에 나오는 cat 과 head -N 만 흉내 낸다."""
    name, *rest = run.command.argv
    if name not in ("cat", "head"):
        raise ValueError(f"지원하지 않는 셸 명령입니다: {run.command.line}")
    lines = Path(rest[-1]).read_text(encoding="utf-8").splitlines()
    shown = lines if name == "cat" else lines[: int(rest[0].lstrip("-"))]
    run.chunks.append(("stdout", "\n".join(shown)))
    _Tracer(run, root).add("file", file=Path(rest[-1]).name)


@contextlib.contextmanager
def _workspace() -> Iterator[Path]:
    """samples 만 복사한 임시 폴더에서 실행한다. 사용자의 data 폴더는 건드리지 않는다."""
    before = Path.cwd()
    with tempfile.TemporaryDirectory() as folder:
        shutil.copytree(ROOT / "samples", Path(folder) / "samples")
        os.chdir(folder)
        try:
            yield Path(DATA_DIR)
        finally:
            os.chdir(before)


def record(groups: Iterator[tuple[Command, ...]] | tuple[tuple[Command, ...], ...]) -> list[list[Run]]:
    """묶음마다 명령을 차례로 실행한 기록. 상태는 처음부터 끝까지 이어진다."""
    recorded = []
    with _workspace() as root:
        for commands in groups:
            runs = [Run(command) for command in commands]
            for run in runs:
                (_run_app if run.command.is_app else _run_shell)(run, root)
            recorded.append(runs)
    return recorded
