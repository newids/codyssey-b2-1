"""나레이션 대본과 저장된 음성이 맞는지 확인한다. 화면 시각과의 겹침은 녹화할 때 timeline() 이 검사한다."""

from __future__ import annotations

import sys
import unittest
from pathlib import Path

VIDEO = Path(__file__).resolve().parents[1] / "video"
sys.path.insert(0, str(VIDEO))

import voiceover  # noqa: E402


class VoiceoverTests(unittest.TestCase):
    def test_every_script_line_has_its_recorded_clip(self) -> None:
        clips = voiceover.load_clips()
        self.assertEqual([c["text"] for c in clips], [text for _, _, text in voiceover.SCRIPT])
        for clip in clips:
            with self.subTest(file=clip["file"]):
                self.assertTrue((VIDEO / "voice" / clip["file"]).exists())

    def test_script_scenes_exist_in_film_in_order(self) -> None:
        source = (VIDEO / "scenes.js").read_text(encoding="utf-8")
        scenes = list(dict.fromkeys(scene for scene, _, _ in voiceover.SCRIPT))
        places = [source.find(f"name:'{scene}'") for scene in scenes]
        self.assertNotIn(-1, places)
        self.assertEqual(places, sorted(places))

    def test_timeline_rejects_overlapping_lines(self) -> None:
        starts = {scene: 0.0 for scene, _, _ in voiceover.SCRIPT}
        with self.assertRaisesRegex(ValueError, "겹칩니다"):
            voiceover.timeline(starts)


if __name__ == "__main__":
    unittest.main()
