"""stage.html 을 evaluation.mp4 로 녹화한다. 녹화와 소리 합성은 demo/video 의 것을 그대로 쓴다.

    python -m demo.evaluation.record            # Playwright(Chromium), numpy, ffmpeg 가 필요하다
    python -m demo.evaluation.record --audio    # 이미 있는 evaluation.mp4 의 소리만 바꾼다
"""

from __future__ import annotations

import sys
from pathlib import Path
from typing import Any

from .script import VOICE, scenes

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent / "video"))

import record_guide  # noqa: E402
import sound  # noqa: E402

BAR_SECONDS = 2.5  # 한 마디의 길이(초). 96 BPM
# 항목 묶음마다 악기 구성을 바꿔 7분 동안 같은 음악이 되풀이되는 느낌을 줄인다. 순서는 sound.LAYERS 와 같다.
LEVELS = {
    "intro": (0.8, 0.4, 0.0, 0.0, 0.0, 0.6),
    "1": (0.8, 0.6, 0.7, 0.4, 0.3, 0.0),
    "2": (0.9, 0.4, 0.6, 0.0, 0.0, 0.5),
    "3": (0.8, 0.7, 0.6, 0.35, 0.25, 0.0),
    "4": (0.9, 0.5, 0.8, 0.5, 0.4, 0.4),
    "outro": (1.0, 0.7, 0.7, 0.0, 0.0, 1.0),
}


def levels(scene: str) -> tuple[float, ...]:
    return LEVELS.get(scene) or LEVELS[scene[0]]


def placed_voice() -> list[tuple[float, dict[str, Any]]]:
    return [(scene["start"] + at, clip) for scene in scenes() for at, clip in scene["voice"]]


def write_sound(film: dict[str, Any], path: str) -> None:
    score = sound.Score(round(film["finale"] / BAR_SECONDS), {scene["name"]: levels(scene["name"]) for scene in film["scenes"]})
    sound.write(film, path, placed=placed_voice(), folder=str(VOICE), score=score)


def main() -> None:
    page = (HERE / "stage.html").as_uri() + "#still"
    record_guide.make(str(HERE / "evaluation.mp4"), page, write_sound, audio_only="--audio" in sys.argv[1:])


if __name__ == "__main__":
    main()
