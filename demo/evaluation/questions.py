"""평가 항목을 docs/04-evaluation-checklist.md 에서 그대로 읽는다. 질문 문장은 여기 말고 다른 곳에 적지 않는다."""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCE = ROOT / "docs" / "04-evaluation-checklist.md"
GROUP = re.compile(r"^## 항목 (\d) — (.+)$")
QUESTION = re.compile(r"^### (\d-\d)\. (.+)$")


@dataclass(frozen=True)
class Question:
    id: str
    group: str
    text: str


def load_questions(source: Path = SOURCE) -> tuple[Question, ...]:
    groups: dict[str, str] = {}
    questions: list[Question] = []
    for line in source.read_text(encoding="utf-8").splitlines():
        if group := GROUP.match(line):
            groups = {**groups, group[1]: group[2]}
        elif question := QUESTION.match(line):
            questions = [*questions, Question(question[1], groups[question[1][0]], question[2])]
    return tuple(questions)
