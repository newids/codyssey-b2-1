"""평가 답변 영상의 나레이션 음성을 만든다. 음성 합성은 demo/video/voiceover.py 의 것을 쓴다.

    python -m demo.evaluation.voice     # voice/ 를 다시 만든다 (supertonic, ffmpeg 필요)

대본(script.py)에서 고친 문장만 새로 만든다. 파일 이름은 문장에서 정하므로 순서를 바꿔도 다시 만들지 않는다.
"""

from __future__ import annotations

import hashlib
import json
import os
import sys
from pathlib import Path

from .script import VOICE, spoken

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "video"))

import voiceover  # noqa: E402


def file_name(text: str) -> str:
    return hashlib.sha256(f"{voiceover.VOICE}|{voiceover.SPEED}|{text}".encode()).hexdigest()[:12] + ".ogg"


def main() -> None:
    from supertonic import TTS

    manifest, texts = VOICE / "clips.json", spoken()
    VOICE.mkdir(exist_ok=True)
    made = {c["file"]: c for c in json.loads(manifest.read_text(encoding="utf-8"))["clips"]} if manifest.exists() else {}
    tts = TTS(model_dir=os.environ.get("SUPERTONIC_MODEL_DIR"))
    style, clips = tts.get_voice_style(voiceover.VOICE), []
    for text in texts:
        name = file_name(text)
        seconds = made[name]["seconds"] if name in made and (VOICE / name).exists() else voiceover.synthesize(tts, style, text, str(VOICE / name))
        clips = [*clips, {"file": name, "text": text, "seconds": seconds}]
    rows = ",\n".join("  " + json.dumps(clip, ensure_ascii=False) for clip in clips)
    manifest.write_text(f'{{"model": "supertonic-3", "clips": [\n{rows}\n]}}\n', encoding="utf-8")
    for old in set(VOICE.glob("*.ogg")) - {VOICE / clip["file"] for clip in clips}:
        old.unlink()  # 대본에서 빠진 문장
    print(f"음성 {len(clips)}개, {sum(clip['seconds'] for clip in clips):.1f}초")


if __name__ == "__main__":
    main()
