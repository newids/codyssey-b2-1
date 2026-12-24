"""시연 가이드에 적힌 출력이 실제 실행 결과와 같은지 확인한다."""

from __future__ import annotations

import unittest

from demo.recorder import record
from demo.scenario import load_chapters
from demo.verify import compare, matches


class ScenarioTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.chapters = load_chapters()
        cls.recorded = record(tuple(chapter.commands for chapter in cls.chapters))

    def test_every_documented_output_equals_real_output(self) -> None:
        for chapter, runs in zip(self.chapters, self.recorded):
            for expected, run in compare(chapter, runs):
                with self.subTest(chapter=chapter.number, line=expected.line):
                    self.assertIsNotNone(run, "실제 출력과 다르거나 부록 A 에 없는 명령입니다.")

    def test_ellipsis_skips_lines_but_other_differences_fail(self) -> None:
        self.assertTrue(matches(["a", "...", "c"], ["a", "b", "b", "c"]))
        self.assertFalse(matches(["a", "...", "d"], ["a", "b", "c"]))
        self.assertFalse(matches(["a"], ["a", "b"]))

    def test_chapters_carry_talking_points_and_evaluation_items(self) -> None:
        self.assertEqual([c.number for c in self.chapters], list(range(1, 10)))
        for chapter in self.chapters:
            self.assertTrue(chapter.points and chapter.items and chapter.commands)

    def test_update_is_recorded_before_and_after_atomic_replace(self) -> None:
        update = next(r for r in self.recorded[4] if r.command.argv[1] == "update")
        before = next(e for e in update.events if e["op"] == "tmp")
        after = next(e for e in update.events if e["op"] == "replace")
        amount = lambda rows: next(row[4] for row in rows if row[0] == "TX-000004")
        self.assertEqual((amount(before["state"]["tx"]), amount(before["tmp"])), (15000, 18000))
        self.assertEqual(amount(after["state"]["tx"]), 18000)


if __name__ == "__main__":
    unittest.main()
