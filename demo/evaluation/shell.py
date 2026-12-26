"""임시 폴더에서 `python -m budget_app` 을 새 프로세스로 실행한다. 화면에는 b 로 줄여 적는다."""

from __future__ import annotations

import contextlib
import os
import re
import shlex
import subprocess
import sys
import tempfile
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Iterator, Sequence

from demo.recorder import stabilize

from .questions import ROOT

PROMPT = re.compile(r"^(?:[^\n:]+: ?)+(?=\[)")  # 답을 파이프로 넣으면 물음이 한 줄에 이어 찍힌다


@dataclass(frozen=True)
class Shell:
    folder: Path

    @property
    def data(self) -> Path:
        return self.folder / "data"

    def python(self, *args: str, answers: Sequence[str] = ()) -> subprocess.CompletedProcess[str]:
        env = {**os.environ, "PYTHONPATH": str(ROOT), "PYTHONIOENCODING": "utf-8", "PYTHONDONTWRITEBYTECODE": "1", "COLUMNS": "200"}
        return subprocess.run(
            [sys.executable, *args], cwd=self.folder, env=env, input="".join(f"{a}\n" for a in answers),
            capture_output=True, text=True, encoding="utf-8", check=False,
        )

    def b(self, *args: str, answers: Sequence[str] = ()) -> dict[str, Any]:
        done = self.python("-m", "budget_app", *args, answers=answers)
        return {
            "line": shlex.join(("b", *args)),
            "out": PROMPT.sub("", stabilize(done.stdout.rstrip("\n")), count=1) if answers else stabilize(done.stdout.rstrip("\n")),
            "err": stabilize(done.stderr.rstrip("\n")),
            "code": done.returncode,
        }

    def lines(self, name: str) -> list[str]:
        return (self.data / name).read_text(encoding="utf-8").splitlines()


@contextlib.contextmanager
def shell() -> Iterator[Shell]:
    with tempfile.TemporaryDirectory() as folder:
        yield Shell(Path(folder))
