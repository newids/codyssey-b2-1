"""시연 가이드에 적힌 기대 출력을 실제 실행 기록과 맞춰 본다."""

from __future__ import annotations

from typing import Sequence

from .recorder import Run, stabilize
from .scenario import EXIT_ECHO, Chapter, Expected

ELLIPSIS_LINE = "..."


def matches(expected: Sequence[str], actual: Sequence[str]) -> bool:
    """'...' 줄은 몇 줄이든 건너뛴다는 뜻이다."""
    if not expected:
        return not actual
    if expected[0].strip() == ELLIPSIS_LINE:
        return any(matches(expected[1:], actual[skip:]) for skip in range(len(actual) + 1))
    is_same = bool(actual) and expected[0].rstrip() == actual[0].rstrip()
    return is_same and matches(expected[1:], actual[1:])


def _printed(run: Run, expected: Expected) -> list[str]:
    lines = run.output.split("\n") if run.output else []
    return [*lines, f"exit={run.code}"] if expected.line.endswith(EXIT_ECHO) else lines


def compare(chapter: Chapter, runs: Sequence[Run]) -> list[tuple[Expected, Run | None]]:
    """본문의 명령마다 출력이 같은 실행을 차례대로 짝짓는다. 없으면 None."""
    pairs: list[tuple[Expected, Run | None]] = []
    start = 0
    for expected in chapter.expected:
        line = expected.line.removesuffix(EXIT_ECHO)
        output = tuple(stabilize(text) for text in expected.output)
        found = next(
            (
                index
                for index in range(start, len(runs))
                if runs[index].command.line == line and matches(output, _printed(runs[index], expected))
            ),
            None,
        )
        pairs.append((expected, None if found is None else runs[found]))
        start = start if found is None else found + 1
    return pairs
