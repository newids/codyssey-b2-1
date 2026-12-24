"""모션 그래픽에 쓰는 숫자와 화면 내용. 문서, 소스, 실행 기록에서 읽는다."""

from __future__ import annotations

import re
import unittest
from typing import Any

from .recorder import Run
from .scenario import ROOT, Chapter
from .verify import compare

APP = ROOT / "budget_app"
MISSION = ROOT / "docs" / "01-mission-guide.md"
REPORT = ROOT / "docs" / "02-result-report.md"
CHECKLIST = ROOT / "docs" / "04-evaluation-checklist.md"
# 결과 장면에서 보여 줄 명령: (단계, 명령의 앞부분)
RESULT_LINES = (
    (4, "b budget set"),
    (4, "b summary"),
    (5, "b update"),
    (5, "b delete"),
    (7, "b import"),
)
MODULE = re.compile(r"`(\w+\.py)`")


def film_data(chapters: tuple[Chapter, ...], recorded: list[list[Run]]) -> dict[str, Any]:
    pairs = [pair for chapter, runs in zip(chapters, recorded) for pair in compare(chapter, runs)]
    last_add = recorded[1][-1]
    after_adds, final = last_add.events[-1]["state"], recorded[-1][-1].events[-1]["state"]
    update = _find(recorded, 5, "b update")
    return {
        "steps": build_steps(),
        "modules": len(list(APP.glob("*.py"))),
        "tests": count_tests(),
        "checks": _number(r"체크리스트 (\d+)개 항목", CHECKLIST),
        "stream": {
            "rows": _number(r"거래 (\d+)만 건", REPORT),
            "size": _text(r"거래 \d+만 건\(([\d.]+MB)\)", REPORT),
            "stream": _text(r"스트리밍 `list_recent\(10\)` \| 약 (\w+)", REPORT),
            "all": _text(r"전부 리스트로 읽은 뒤 정렬 \| 약 (\w+)", REPORT),
        },
        "rejects": [text for name, text in last_add.chunks if name == "stderr" and text.strip()],
        "before": after_adds["tx"],
        "after": next(e["tmp"] for e in update.events if e["op"] == "tmp"),
        "final": final,
        "summary": next(e["sum"] for e in _find(recorded, 4, "b summary").events if e["op"] == "sum"),
        "result": [_transcript(_find(recorded, *key)) for key in RESULT_LINES],
        "missing": _transcript(recorded[4][-1]),
        "matched": [sum(run is not None for _, run in pairs), len(pairs)],
    }


def _find(recorded: list[list[Run]], chapter: int, prefix: str) -> Run:
    return next(run for run in recorded[chapter - 1] if run.command.line.startswith(prefix))


def _transcript(run: Run) -> dict[str, Any]:
    return {"line": run.command.line, "out": run.output, "code": run.code}


def build_steps() -> list[dict[str, Any]]:
    """미션 가이드 4장의 단계 이름과, 그 단계에서 처음 나오는 모듈의 줄 수."""
    text = MISSION.read_text(encoding="utf-8")
    section = text.split("## 4. 단계별 구현 순서", 1)[1].split("\n## 5.", 1)[0]
    parts = re.split(r"^### (\d)단계 — (.+)$", section, flags=re.M)[1:]
    seen: set[str] = set()
    steps = []
    for number, name, body in zip(parts[0::3], parts[1::3], parts[2::3]):
        files = [f for f in dict.fromkeys(MODULE.findall(body)) if (APP / f).exists() and f not in seen]
        seen.update(files)
        steps.append({"n": int(number), "name": name, "files": files})
    # 가이드에 이름이 안 나오는 모듈(__init__, config)은 뼈대에 넣어 합계가 전체 코드와 같게 한다
    rest = [path.name for path in sorted(APP.glob("*.py")) if path.name not in seen]
    first = {**steps[0], "files": [*steps[0]["files"], *rest]}
    return [{**s, "lines": sum(map(_lines, s["files"]))} for s in (first, *steps[1:])]


def _lines(name: str) -> int:
    return len((APP / name).read_text(encoding="utf-8").splitlines())


def count_tests() -> int:
    return unittest.TestLoader().discover(str(ROOT / "tests"), top_level_dir=str(ROOT)).countTestCases()


def _text(pattern: str, path: Any) -> str:
    matched = re.search(pattern, path.read_text(encoding="utf-8"))
    if matched is None:
        raise ValueError(f"{path.name} 에서 찾을 수 없습니다: {pattern}")
    return matched.group(1)


def _number(pattern: str, path: Any) -> int:
    return int(_text(pattern, path))
