"""생성된 HTML 이 지금의 코드·문서와 맞는지, 단계 기록이 사실과 맞는지 확인한다."""

from __future__ import annotations

import unittest
from unittest import mock

from demo.build import build, outdated, player_data
from demo.film import APP, build_steps
from demo.recorder import record
from demo.scenario import load_chapters


class BuildTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.pages = build()
        chapters = load_chapters()
        cls.data = player_data(chapters, record(tuple(c.commands for c in chapters)))

    def test_saved_pages_are_up_to_date(self) -> None:
        self.assertEqual(outdated(self.pages), [], "python -m demo.build 로 다시 만드세요.")

    def test_pages_link_to_each_other_and_to_repository(self) -> None:
        pages = {path.parent.name: html for path, html in self.pages.items()}
        links = {
            "player": '<a href="../video/index.html">가이드 영상</a>',
            "video": '<a href="../player/index.html">시연 재생기</a>',
        }
        evaluation = '<a href="../evaluation/index.html">평가 답변 영상</a>'
        repository = '<a class="icon" href="https://github.com/newids/codyssey-b2-1" aria-label="GitHub 저장소"'
        for name, link in links.items():
            with self.subTest(page=name):
                self.assertIn(link, pages[name])
                self.assertIn(evaluation, pages[name])
                self.assertIn(repository, pages[name])

    def test_build_refuses_when_guide_and_output_differ(self) -> None:
        with mock.patch("demo.build.film_data", return_value={"matched": [28, 29]}):
            with self.assertRaisesRegex(ValueError, "1개"):
                build()

    def test_every_command_ends_with_its_full_output(self) -> None:
        for chapter in self.data["chapters"]:
            for command in chapter["cmds"]:
                with self.subTest(line=command["line"]):
                    self.assertEqual(command["steps"][-1]["shown"], len(command["chunks"]))

    def test_id_lookup_stops_reading_at_first_match(self) -> None:
        lookup = next(c for c in self.data["chapters"][2]["cmds"] if c["line"] == "b list --id 4")
        scan = lookup["steps"][0]
        self.assertEqual((len(scan["ids"]), scan["hits"]), (4, ["TX-000004"]))

    def test_step_line_counts_add_up_to_whole_app(self) -> None:
        total = sum(len(p.read_text(encoding="utf-8").splitlines()) for p in APP.glob("*.py"))
        self.assertEqual(sum(step["lines"] for step in build_steps()), total)


if __name__ == "__main__":
    unittest.main()
