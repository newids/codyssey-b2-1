"""평가 답변 영상의 화면과 플레이어를 만든다.

    python -m demo.evaluation.build            # stage.html(녹화용 화면), index.html(플레이어)을 다시 만든다
    python -m demo.evaluation.build --check    # 저장된 파일이 최신인지만 확인한다 (다르면 종료 코드 1)

앱을 임시 폴더에서 실제로 실행한 결과(evidence.py)와 대본의 시간표(script.py)를 HTML 에 넣는다.
"""

from __future__ import annotations

import argparse
import sys
from pathlib import Path
from typing import Any

from demo.build import _embed as embed
from demo.build import outdated

from .evidence import collect
from .questions import ROOT
from .script import scenes

HERE = Path(__file__).resolve().parent
PARTS = (ROOT / "demo" / "video" / "engine.js", *(HERE / f"{name}.js" for name in ("frame", "part1", "part2", "part3", "part4", "stage")))


def player_scenes(timeline: list[dict[str, Any]]) -> list[dict[str, Any]]:
    """플레이어에는 음성 파일 정보가 필요 없다."""
    return [{key: value for key, value in scene.items() if key != "voice"} for scene in timeline]


def build() -> dict[Path, str]:
    """{저장할 경로: 내용}"""
    timeline = player_scenes(scenes())
    return {
        HERE / "stage.html": embed(HERE / "stage_template.html", {"scenes": timeline, "evidence": collect()}, PARTS),
        HERE / "index.html": embed(HERE / "template.html", {"scenes": timeline}),
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="평가 답변 영상의 화면과 플레이어 생성기")
    parser.add_argument("--check", action="store_true", help="저장된 파일이 최신인지 확인만 한다")
    args = parser.parse_args()
    pages = build()
    if args.check:
        stale = outdated(pages)
        for path in stale:
            print(f"다시 만들어야 합니다: {path.relative_to(ROOT)}", file=sys.stderr)
        return 1 if stale else 0
    for path, html in pages.items():
        path.write_text(html, encoding="utf-8")
        print(f"{path.relative_to(ROOT)} ({len(html.encode()):,} bytes)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
