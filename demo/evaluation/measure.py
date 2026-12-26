"""평가 답변 영상에 나오는 측정값을 다시 잰다. 결과는 measured.json 에 저장한다.

    python -m demo.evaluation.measure

메모리와 시간은 컴퓨터마다 다르므로 영상을 만들 때마다 재지 않고, 앱의 저장·조회 코드를 고쳤을 때만 다시 실행한다.
시간은 다른 프로그램의 영향을 덜 받도록 CPU 시간을 여러 번 재서 가장 작은 값을 쓴다.
타입 검사에는 uvx(mypy 실행)가 필요하다.
"""

from __future__ import annotations

import json
import re
import subprocess
import tempfile
import time
import tracemalloc
from pathlib import Path
from typing import Any, Callable

from budget_app.app import AppContext, create_app
from budget_app.models import TransactionInput

RESULT = Path(__file__).with_name("measured.json")
SIZES = (1_000, 10_000, 100_000)
CATEGORIES = ("food", "transport", "shopping", "etc")
ROUNDS = 5
ROOT = Path(__file__).resolve().parents[2]
# 반환 타입을 어긴 코드. 앞 세 줄은 화면에 보이지 않는 준비 코드다.
WRONG = ("len(repository.iter_all())", 'repository.find_by_id("TX-000001").amount')
SETUP = """from budget_app.repository import TransactionRepository

def check(repository: TransactionRepository) -> None:
"""


def fill(app: AppContext, count: int) -> None:
    """24개월에 고르게 퍼진 거래를 만든다."""
    app.ledger.add_transactions(
        [
            TransactionInput(
                date=f"{2023 + i % 24 // 12}-{i % 12 + 1:02d}-{i % 28 + 1:02d}",
                type="expense",
                category=CATEGORIES[i % len(CATEGORIES)],
                amount=1_000 + i % 50 * 500,
                memo="점심",
                tags=("meal",),
            )
            for i in range(count)
        ]
    )


def fastest(work: Callable[[], Any]) -> float:
    spent = []
    for _ in range(ROUNDS):
        begin = time.process_time()
        work()
        spent.append(time.process_time() - begin)
    return round(min(spent), 3)


def peak_kb(work: Callable[[], Any]) -> int:
    tracemalloc.start()
    work()
    peak = tracemalloc.get_traced_memory()[1]
    tracemalloc.stop()
    return round(peak / 1024)


def measure(count: int) -> dict[str, Any]:
    with tempfile.TemporaryDirectory() as folder:
        app = create_app(Path(folder))
        fill(app, count)
        ledger, middle = app.ledger, f"TX-{count // 2:06d}"
        repository = ledger._transactions  # noqa: SLF001  비교용으로 전부 읽기를 직접 해 본다
        return {
            "count": count,
            "stream_kb": peak_kb(lambda: ledger.list_recent(10)),
            "all_kb": peak_kb(lambda: sorted(repository.iter_all(), key=lambda tx: tx.sort_key)),
            "list_s": fastest(lambda: ledger.list_recent(10)),
            "update_s": fastest(lambda: ledger.update_transaction(middle, {"memo": "수정"})),
        }


def mypy(target: str) -> str:
    done = subprocess.run(
        ["uvx", "mypy", "--strict", "--no-pretty", "--cache-dir=/dev/null", target],
        cwd=ROOT, capture_output=True, text=True, check=False,
    )
    if not done.stdout:
        raise RuntimeError(f"mypy 를 실행하지 못했습니다: {done.stderr}")
    return done.stdout.strip()


def type_check() -> dict[str, Any]:
    with tempfile.TemporaryDirectory() as folder:
        path = Path(folder) / "wrong.py"
        path.write_text(SETUP + "".join(f"    {line}\n" for line in WRONG), encoding="utf-8")
        found = re.findall(r": error: (.+?)\s+\[[\w-]+\]$", mypy(str(path)), re.M)
    return {"app": mypy("budget_app"), "wrong": [list(pair) for pair in zip(WRONG, found, strict=True)]}


if __name__ == "__main__":
    result = {"ledger": [measure(count) for count in SIZES], "mypy": type_check()}
    RESULT.write_text(json.dumps(result, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(RESULT.read_text(encoding="utf-8"))
