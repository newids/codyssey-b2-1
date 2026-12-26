"""평가 답변 영상에 나오는 출력, 파일 내용, 코드를 모은다. 모두 지금의 앱을 실행하거나 소스를 읽어 얻는다.

메모리와 시간, mypy 결과만 measure.py 로 미리 잰 값(measured.json)을 쓴다.
"""

from __future__ import annotations

import ast
import csv
import inspect
import json
import os
import signal
import subprocess
import sys
import textwrap
import threading
import time
from pathlib import Path
from typing import Any

from budget_app import commands, config, csv_io, repository, services, storage
from budget_app.decorators import handle_errors

from .questions import ROOT
from .shell import Shell, shell

APP = ROOT / "budget_app"
SAMPLE = str(ROOT / "samples" / "import_sample.csv")
LUNCH = ("2024-01-08", "expense", "food", "12000", "점심", "meal")
TRICKY = ("2024-01-20", "expense", "food", "18000", '저녁 "모임", 친구와', "meal,friends")
MONTH = ("--month", "2024-01")
# 계층은 위에서 아래 순서. 의존 방향은 import 문을 읽어 확인한다.
LAYERS = (
    ("화면", ("__main__", "cli", "commands", "prompts", "formatter", "app")),
    ("업무 규칙", ("services", "recurring", "csv_io", "backup")),
    ("저장", ("repository", "stores", "storage")),
    ("모델", ("models", "validators")),
)
COMMON = ("errors", "decorators", "config", "__init__")
BROKEN_CSV = """date,type,category,amount,memo,tags
2024-02-01,expense,food,9000,점심,meal
2024-02-30,expense,food,8000,없는 날짜,
2024-02-03,expense,food,7000,간식,
2024-02-04,expense,food,-500,음수 금액,
2024-02-05,income,salary,3000000,월급,
"""


def _with_sample(sh: Shell) -> Shell:
    sh.b("import", "--from", SAMPLE)
    return sh


def _write(sh: Shell, name: str, text: str) -> str:
    (sh.folder / name).write_text(text, encoding="utf-8")
    return name


def eight_commands() -> list[dict[str, Any]]:
    with shell() as sh:
        (sh.folder / "sample.csv").write_bytes(Path(SAMPLE).read_bytes())
        return [
            sh.b("add", answers=LUNCH),
            sh.b("import", "--from", "sample.csv"),
            sh.b("list", "--limit", "1"),
            sh.b("search", "--tag", "friends"),
            sh.b("summary", *MONTH),
            sh.b("update", "--id", "TX-000001", "--amount", "13000"),
            sh.b("export", *MONTH, "--out", "jan.csv"),
            sh.b("delete", "--id", "TX-000001"),
        ]


def restart() -> dict[str, Any]:
    with shell() as sh:
        first = sh.b("add", answers=LUNCH)
        more = [sh.b("budget", "set", *MONTH, "--amount", "300000"), sh.b("category", "add", "--name", "gym")]
        files = [[path.name, len(sh.lines(path.name))] for path in config.DataPaths(sh.data).data_files]
        second = [sh.b("list"), sh.b("budget", "list"), sh.b("category", "list")]
        return {"first": first, "more": more, "files": files, "second": second}


def category() -> dict[str, Any]:
    with shell() as sh:
        added = sh.b("category", "add", "--name", "gym")
        for day in ("03", "17"):
            sh.b("add", answers=(f"2024-01-{day}", "expense", "gym", "30000", "운동", ""))
        sh.b("recurring", "add", "--day", "3", "--type", "expense", "--category", "gym", "--amount", "30000")
        blocked = sh.b("category", "remove", "--name", "gym")
        before = _categories_in_use(sh)
        moved = sh.b("category", "remove", "--name", "gym", "--replace-with", "etc")
        return {"added": added, "blocked": blocked, "moved": moved, "before": before, "after": _categories_in_use(sh)}


def _categories_in_use(sh: Shell) -> dict[str, list[str]]:
    def read(name: str, key: str) -> list[str]:
        return [json.loads(line)[key] for line in sh.lines(name)]

    return {"rules": read("recurring.jsonl", "category"), "tx": read("transactions.jsonl", "category"), "names": read("categories.jsonl", "name")}


def budgets() -> dict[str, Any]:
    with shell() as sh:
        _with_sample(sh)
        rows = []
        for amount in (520_000, 300_000, 250_000):
            saved = sh.b("budget", "set", *MONTH, "--amount", str(amount))
            out = sh.b("summary", *MONTH)["out"].split("\n")
            rows.append({"amount": amount, "saved": saved, "lines": [x for x in out if x.startswith(("예산:", "["))][1:]})
        spent = next(x for x in out if x.startswith("총 지출"))
        return {"rows": rows, "spent": spent, "stored": sh.lines("budgets.jsonl"), "warn": config.BUDGET_WARNING_RATE}


def csv_round_trip() -> dict[str, Any]:
    with shell() as first, shell() as second:
        first.b("add", answers=TRICKY)
        first.b("export", *MONTH, "--out", "jan.csv")
        raw = (first.folder / "jan.csv").read_bytes()
        (second.folder / "jan.csv").write_bytes(b"\xef\xbb\xbf" + raw)  # 엑셀이 붙이는 BOM 을 흉내 낸다
        done = second.b("import", "--from", "jan.csv")
        stored = [sh.lines("transactions.jsonl")[0] for sh in (first, second)]
        header, row = raw.decode("utf-8").splitlines()
        return {
            "columns": list(csv_io.CSV_COLUMNS), "required": list(csv_io.REQUIRED_COLUMNS), "header": header, "row": row,
            "cells": next(csv.reader([row])), "json": stored[0], "same": stored[0] == stored[1],
            "bom": raw.startswith(b"\xef\xbb\xbf"), "done": done["out"],
        }


def broken_file() -> dict[str, Any]:
    with shell() as sh:
        _with_sample(sh)
        path = sh.data / "transactions.jsonl"
        lines = path.read_text(encoding="utf-8").splitlines()
        cut = lines[1][:46]
        path.write_text("\n".join([lines[0], cut, *lines[2:]]) + "\n", encoding="utf-8")
        shown = sh.b("list")
        bare = sh.python("-c", "from budget_app.cli import main; main.__wrapped__(['list'])").stderr
        others = [sh.b("import", "--from", "none.csv"), sh.b("budget", "set", *MONTH, "--amount", "-1")]
        return {"lines": [lines[0], cut, lines[2]], "shown": shown, "bare": _frames(bare), "others": others}


def _frames(trace: str) -> list[str]:
    """이어진 추적 가운데 마지막 것에서 앱 코드의 위치와 오류 줄만 남긴다. 경로에서 개인 폴더 이름을 지운다."""
    head = "Traceback (most recent call last):"
    last = trace.strip().rsplit(head, 1)[1].splitlines()
    return [head, *(line.replace(str(APP), "budget_app") for line in last if f'File "{APP}' in line), last[-1]]


def exit_codes() -> list[dict[str, Any]]:
    def explode() -> int:
        raise RuntimeError("boom")

    with shell() as sh:
        normal, wrong, usage = sh.b("list"), sh.b("delete", "--id", "TX-000099"), sh.b("summary")
        unexpected = sh.python("-c", _source(explode, handle_errors)).returncode
        return [
            {"code": normal["code"], "name": "정상", "line": normal["line"]},
            {"code": wrong["code"], "name": "입력·데이터 오류", "line": wrong["line"]},
            {"code": usage["code"], "name": "명령 형식 오류", "line": usage["line"]},
            {"code": unexpected, "name": "예상 못 한 오류", "line": "오류를 일부러 일으킴"},
            {"code": _interrupted(sh), "name": "Ctrl+C 중단", "line": "b add 도중 Ctrl+C"},
        ]


def _source(func: Any, wrapper: Any) -> str:
    body = textwrap.dedent(inspect.getsource(func))
    return f"import sys\nfrom budget_app.decorators import {wrapper.__name__}\n{body}\nsys.exit({wrapper.__name__}({func.__name__})())"


def _interrupted(sh: Shell) -> int:
    """입력을 기다리는 add 에 실제로 Ctrl+C(SIGINT)를 보낸다."""
    code = "import signal,sys; signal.signal(signal.SIGINT, signal.default_int_handler); from budget_app.cli import main; sys.exit(main(['add']))"
    process = subprocess.Popen(
        [sys.executable, "-u", "-c", code], cwd=sh.folder, env={**os.environ, "PYTHONPATH": str(ROOT), "PYTHONIOENCODING": "utf-8", "PYTHONDONTWRITEBYTECODE": "1"},
        stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
    )
    assert process.stdout is not None
    guard = threading.Timer(20, process.kill)  # 물음이 끝내 나오지 않아도 멈춰 있지 않게 한다
    guard.start()
    try:
        seen = b""
        while "날짜".encode() not in seen:  # 물음이 나온 뒤에 보내야 준비 중에 끊기지 않는다
            byte = process.stdout.read(1)
            if not byte:
                raise RuntimeError(f"add 가 입력을 묻기 전에 끝났습니다: {seen.decode(errors='replace')}")
            seen += byte
        time.sleep(0.2)
        process.send_signal(signal.SIGINT)
        process.communicate()
    finally:
        guard.cancel()
    return process.returncode


def modules() -> dict[str, Any]:
    layer = {name: i for i, (_, names) in enumerate(LAYERS) for name in names}
    edges = []
    for name in layer:
        tree = ast.parse((APP / f"{name}.py").read_text(encoding="utf-8"))
        for node in (n for n in ast.walk(tree) if isinstance(n, ast.ImportFrom) and n.level):
            targets = [node.module] if node.module else [alias.name for alias in node.names]
            edges += [[name, target] for target in targets if target in layer]
    return {
        "layers": [[title, list(names)] for title, names in LAYERS], "common": list(COMMON),
        "edges": sorted(edges), "upward": [e for e in edges if layer[e[0]] > layer[e[1]]],
        "files": sorted(p.stem for p in APP.glob("*.py")),
    }


def two_classes() -> dict[str, list[str]]:
    def methods(cls: type) -> list[str]:
        return [name for name, member in vars(cls).items() if inspect.isfunction(member) and not name.startswith("_")]

    return {"repository": methods(repository.TransactionRepository), "service": methods(services.BudgetService)}


CRASH = """
import os, sys
real = os.replace
def die(*args):
    if {after}:
        real(*args)
    os._exit(9)
os.{name} = die
from budget_app.cli import main
main(["update", "--id", "TX-000003", "--amount", "99000"])
"""


def crashes() -> dict[str, Any]:
    """update 도중 프로세스를 실제로 죽이고, 다음 실행에서 무엇이 읽히는지 본다."""
    points = (("임시 파일에 쓰는 중", "fsync", False), ("바꾸기 직전", "replace", False), ("바꾼 직후", "replace", True))
    rows = []
    for name, target, after in points:
        with shell() as sh:
            _with_sample(sh)
            path = sh.data / "transactions.jsonl"
            before = path.read_bytes()
            died = sh.python("-c", CRASH.format(name=target, after=after)).returncode
            again = sh.b("search", "--id", "TX-000003")
            rows.append({
                "name": name, "died": died, "kept": path.read_bytes() == before, "readable": again["code"] == 0,
                "amount": json.loads(sh.lines("transactions.jsonl")[2])["amount"], "count": len(sh.lines("transactions.jsonl")),
                "left": len(list(sh.data.glob(".*.tmp"))),
            })
    with shell() as sh:
        _with_sample(sh)
        refused = [sh.b("update", "--id", "TX-000003", "--amount", "-1"), sh.b("update", "--id", "TX-000099", "--amount", "1")]
        ids = [json.loads(line)["id"] for line in sh.lines("transactions.jsonl")]
        gone = sh.b("delete", "--id", ids[-1])
        return {"points": rows, "refused": refused, "gone": gone, "ids": ids, "next": sh.b("add", answers=LUNCH)["out"]}


def lazy_reading() -> dict[str, Any]:
    """제너레이터에서 하나씩 꺼낼 때마다 실제로 몇 줄을 읽었는지 센다."""
    with shell() as sh:
        _with_sample(sh)
        seen: list[str] = []

        def decode(raw: dict[str, Any]) -> str:
            seen.append(raw["id"])
            return f"{raw['date']} {raw['category']}"

        stream = storage.read_jsonl(sh.data / "transactions.jsonl", decode)
        steps = [{"call": "stream = read_jsonl(...)", "read": len(seen), "got": ""}]
        for _ in range(3):
            got = next(stream)
            steps.append({"call": "next(stream)", "read": len(seen), "got": got})
        stream.close()
        return {"steps": steps, "total": len(sh.lines("transactions.jsonl")), "lines": sh.lines("transactions.jsonl")}


def decorators() -> dict[str, Any]:
    with shell() as sh:
        _with_sample(sh)
        log = sh.b("list", "--limit", "1", "--verbose")["err"].splitlines()
        failed = sh.b("delete", "--id", "TX-000099")
    handlers = [name for name in vars(commands) if name.startswith("cmd_")]
    return {"log": log, "failed": failed, "handlers": len(handlers), "stack": _above(services.BudgetService.list_recent), "main": _above_main()}


def _above(func: Any) -> list[str]:
    source = inspect.getsource(func).splitlines()
    return [line.strip() for line in source if line.strip().startswith(("@", "def "))]


def _above_main() -> list[str]:
    from budget_app.cli import main

    return _above(main)


def signatures() -> list[str]:
    """영상에 인용하는 시그니처. 소스에 그대로 있는지 확인한 뒤 쓴다."""
    wanted = (
        ("repository.py", "def iter_all(self) -> Iterator[Transaction]:"),
        ("services.py", "def list_recent(self, limit: int) -> list[Transaction]:"),
        ("repository.py", "def find_by_id(self, tx_id: str) -> Transaction | None:"),
    )
    for name, line in wanted:
        if line not in (APP / name).read_text(encoding="utf-8"):
            raise ValueError(f"{name} 에 없는 코드입니다: {line}")
    return [line.rstrip(":") for _, line in wanted]


def snippet(func: Any, first: str, last: str) -> list[str]:
    """func 의 소스에서 first 로 시작하는 줄부터 last 로 시작하는 줄까지 그대로 잘라 온다."""
    lines = inspect.getsource(inspect.unwrap(func)).splitlines()
    begin = next(i for i, line in enumerate(lines) if line.strip().startswith(first))
    end = next(i for i, line in enumerate(lines) if i >= begin and line.strip().startswith(last))
    return textwrap.dedent("\n".join(lines[begin : end + 1])).splitlines()


def broken_import() -> list[dict[str, Any]]:
    """잘못된 행 두 개가 섞인 같은 CSV 를 세 가지 방식으로 넣는다."""
    def attempt(*options: str, twice: bool = False) -> dict[str, Any]:
        with shell() as sh:
            _write(sh, "feb.csv", BROKEN_CSV)
            if twice:
                sh.b("import", "--from", "feb.csv")
            before = len(sh.lines("transactions.jsonl")) if twice else 0
            done = sh.b("import", "--from", "feb.csv", *options)
            return {**done, "before": before, "stored": len(sh.lines("transactions.jsonl"))}

    return [attempt(), attempt("--strict"), attempt("--skip-duplicates", twice=True)]


def collect() -> dict[str, Any]:
    return {
        "commands": eight_commands(), "restart": restart(), "category": category(), "budgets": budgets(),
        "csv": csv_round_trip(), "broken": broken_file(), "codes": exit_codes(), "modules": modules(),
        "classes": two_classes(), "crashes": crashes(), "lazy": lazy_reading(), "decorators": decorators(),
        "signatures": signatures(),
        "code": {
            "atomic": snippet(storage.atomic_open, "with temp_path.open", "os.replace"),
            "read": snippet(storage.read_jsonl, "with path.open", "yield"),
            "recent": snippet(services.BudgetService.list_recent, "return", "return"),
        },
        "import": broken_import(), "brokenCsv": BROKEN_CSV.splitlines(),
        "measured": json.loads((Path(__file__).parent / "measured.json").read_text(encoding="utf-8")),
    }
