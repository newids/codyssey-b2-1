"""재생기와 모션 그래픽 생성기.

    python -m demo.build            # demo/player/index.html, demo/video/index.html 을 다시 만든다
    python -m demo.build --check    # 저장된 파일이 최신인지만 확인한다 (다르면 종료 코드 1)

시연 가이드(docs/05-demo-guide.md)의 명령을 임시 폴더에서 실제로 실행한 기록을 HTML 에 넣는다.
"""

from __future__ import annotations

import argparse
import json
import sys
import unittest
from pathlib import Path
from typing import Any

from .film import film_data
from .narration import narrate
from .recorder import Run, record
from .scenario import ROOT, Chapter, load_chapters

PLAYER = ROOT / "demo" / "player"
VIDEO = ROOT / "demo" / "video"
DATA_MARK = "/*DATA*/null"


def player_data(chapters: tuple[Chapter, ...], recorded: list[list[Run]]) -> dict[str, Any]:
    """같은 상태가 여러 번 나오므로 상태는 한 번만 담고 번호로 가리킨다."""
    states: list[dict[str, Any]] = []

    def index(state: dict[str, Any]) -> int:
        if state not in states:
            states.append(state)
        return states.index(state)

    packed = []
    for chapter, runs in zip(chapters, recorded):
        commands = [
            {
                "line": run.command.line,
                "code": run.code,
                "chunks": run.chunks,
                "steps": [{**step, "state": index(step["state"])} for step in narrate(run)],
            }
            for run in runs
        ]
        packed.append(
            {
                "n": chapter.number,
                "title": chapter.title,
                "summary": chapter.summary,
                "duration": chapter.duration,
                "items": chapter.items,
                "points": chapter.points,
                "cmds": commands,
            }
        )
    return {"chapters": packed, "states": states}


def _embed(template: Path, data: dict[str, Any], parts: tuple[Path, ...] = ()) -> str:
    html = template.read_text(encoding="utf-8")
    for part in parts:
        html = html.replace(f"/*{part.stem.upper()}*/", part.read_text(encoding="utf-8"))
    packed = json.dumps(data, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
    return html.replace(DATA_MARK, packed)


def build() -> dict[Path, str]:
    """{저장할 경로: 내용}"""
    chapters = load_chapters()
    recorded = record(tuple(chapter.commands for chapter in chapters))
    film = film_data(chapters, recorded)
    same, total = film["matched"]
    if same != total:
        raise ValueError(f"시연 가이드의 기대 출력 {total}개 중 {total - same}개가 실제 출력과 다릅니다.")
    scripts = tuple(VIDEO / f"{name}.js" for name in ("engine", "scenes", "shots", "cues"))
    return {
        PLAYER / "index.html": _embed(PLAYER / "template.html", player_data(chapters, recorded)),
        VIDEO / "index.html": _embed(VIDEO / "template.html", film, scripts),
    }


def outdated(pages: dict[Path, str]) -> list[Path]:
    return [p for p, html in pages.items() if not p.exists() or p.read_text(encoding="utf-8") != html]


def run_app_tests() -> bool:
    """영상에 '통과'라고 나오므로 실제로 통과하는지 확인한다."""
    suite = unittest.TestLoader().discover(str(ROOT / "tests"), top_level_dir=str(ROOT))
    return unittest.TextTestRunner(verbosity=0).run(suite).wasSuccessful()


def main() -> int:
    parser = argparse.ArgumentParser(description="시연 재생기와 모션 그래픽 생성기")
    parser.add_argument("--check", action="store_true", help="저장된 파일이 최신인지 확인만 한다")
    args = parser.parse_args()
    try:
        pages = build()
    except ValueError as error:
        print(f"{error} python -m unittest discover -s demo -t . 로 차이를 확인하세요.", file=sys.stderr)
        return 1
    stale = outdated(pages)
    if args.check:
        for path in stale:
            print(f"다시 만들어야 합니다: {path.relative_to(ROOT)}", file=sys.stderr)
        return 1 if stale else 0
    if not run_app_tests():
        print("테스트가 실패해 만들지 않았습니다. 고친 뒤 다시 실행하세요.", file=sys.stderr)
        return 1
    for path, html in pages.items():
        path.write_text(html, encoding="utf-8")
        print(f"{path.relative_to(ROOT)} ({len(html.encode()):,} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
