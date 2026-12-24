"""시연 시나리오를 docs/05-demo-guide.md 에서 읽는다.

문서가 유일한 원본이다. 명령은 부록 A(리허설 스크립트)에서, 제목·평가항목·말할 포인트·기대 출력은
1~9단계 본문에서 가져온다. 문서를 고치면 재생기와 모션 그래픽도 따라 바뀐다.
"""

from __future__ import annotations

import re
import shlex
from dataclasses import dataclass
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GUIDE = ROOT / "docs" / "05-demo-guide.md"
DATA_DIR = "./demo-data"
CHAPTER_COUNT = 9
EXIT_ECHO = '; echo "exit=$?"'


@dataclass(frozen=True)
class Command:
    """터미널 한 줄. argv 는 셸 단어, inputs 는 대화형 입력에 차례로 넣을 값."""

    line: str
    argv: tuple[str, ...]
    inputs: tuple[str, ...] = ()

    @property
    def is_app(self) -> bool:
        return self.argv[0] == "b"


@dataclass(frozen=True)
class Expected:
    """본문의 console 블록에 적힌 명령과 출력. '...' 줄은 생략 표시다."""

    line: str
    output: tuple[str, ...]


@dataclass(frozen=True)
class Chapter:
    number: int
    title: str
    summary: str
    duration: str
    items: str
    points: tuple[str, ...]
    commands: tuple[Command, ...]
    expected: tuple[Expected, ...]


def load_chapters(guide: Path = GUIDE) -> tuple[Chapter, ...]:
    text = guide.read_text(encoding="utf-8")
    groups = _command_groups(text)
    overview = _overview(text)
    chapters = []
    for number in range(1, CHAPTER_COUNT + 1):
        heading, body = _section(text, number)
        matched = re.match(r"(.+?)(?: — (.+))? \((.+?)\)$", heading)
        if matched is None:
            raise ValueError(f"제목 형식이 다릅니다: {heading!r} (예: '제목 (1분)')")
        title, summary, duration = matched.groups()
        shown, items = overview[number]
        chapters.append(
            Chapter(
                number=number,
                title=title,
                summary=summary or shown,
                duration=duration.split(",")[0],
                items=items,
                points=_talking_points(body),
                commands=groups[number - 1],
                expected=_expected(body),
            )
        )
    return tuple(chapters)


def _section(text: str, number: int) -> tuple[str, str]:
    matched = re.search(rf"^## {number}\. ([^\n]+)\n(.*?)(?=^## |^---$)", text, re.M | re.S)
    if matched is None:
        raise ValueError(f"{GUIDE.name} 에서 {number}단계를 찾을 수 없습니다.")
    return matched.group(1), matched.group(2)


def _overview(text: str) -> dict[int, tuple[str, str]]:
    """맨 앞 표에서 단계별 (보여 주는 것, 평가항목)을 읽는다."""
    rows = re.findall(r"^\| (\d) \| (.+?) \| (.+?) \|$", text, re.M)
    return {int(number): (_plain(shown), items) for number, shown, items in rows}


def _plain(text: str) -> str:
    """마크다운 기호를 뗀다."""
    return re.sub(r"[`*]", "", text)


def _talking_points(body: str) -> tuple[str, ...]:
    block = body.split("말할 포인트", 1)[1]
    return tuple(_plain(point) for point in re.findall(r"^- (.+)$", block, re.M))


def _expected(body: str) -> tuple[Expected, ...]:
    found: list[Expected] = []
    for block in re.findall(r"```console\n(.*?)```", body, re.S):
        for part in re.split(r"^\$ ", block, flags=re.M)[1:]:
            line, *output = part.rstrip().split("\n")
            found.append(Expected(line, tuple(output)))
    return tuple(found)


def _command_groups(text: str) -> tuple[tuple[Command, ...], ...]:
    """부록 A 를 빈 줄로 나눈다. 첫 묶음의 첫 명령은 1단계, 나머지는 2단계다."""
    script = text.split("## 부록 A", 1)[1].split("```bash\n", 1)[1].split("```", 1)[0]
    body = script.split("\nb() {", 1)[1].split("\n", 1)[1]
    groups = [
        tuple(_parse_command(line) for line in group.strip().split("\n"))
        for group in re.split(r"\n\s*\n", body.strip())
    ]
    chapters = (groups[0][:1], groups[0][1:], *groups[1:])
    if len(chapters) != CHAPTER_COUNT:
        raise ValueError(f"부록 A 의 묶음이 {CHAPTER_COUNT}단계와 맞지 않습니다: {len(chapters)}개")
    return chapters


def _parse_command(raw: str) -> Command:
    line = raw.replace('"$D/', '"' + DATA_DIR + "/")
    line = re.sub(rf'"({re.escape(DATA_DIR)}/[^"]*)"', r"\1", line).strip()
    piped = re.match(r"printf '(.*?)'\s*\|\s*(.+)$", line)
    if piped is None:
        return Command(line, tuple(shlex.split(line)))
    answers = tuple(piped.group(1).split("\\n")[:-1])
    return Command(piped.group(2), tuple(shlex.split(piped.group(2))), answers)
