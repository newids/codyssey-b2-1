"""평가 답변 영상이 평가 항목 문서, 실제 실행 결과, 저장된 음성과 맞는지 확인한다."""

from __future__ import annotations

import json
import re
import unittest
from unittest import mock

from demo.build import outdated
from demo.evaluation import script
from demo.evaluation.build import HERE, build
from demo.evaluation.evidence import COMMON, LAYERS, MONTH, collect
from demo.evaluation.questions import ROOT, SOURCE, load_questions

CARD_SLIDE = 0.55  # frame.js 의 SHUT
READ_LIMIT = 16  # 자막을 1초에 이보다 많이 읽게 하지 않는다


class QuestionTests(unittest.TestCase):
    def test_film_shows_every_question_of_the_checklist_word_for_word(self) -> None:
        source = SOURCE.read_text(encoding="utf-8")
        shown = [scene for scene in script.scenes() if scene["question"]]
        self.assertEqual(len(shown), len(re.findall(r"^### ", source, re.M)))
        self.assertEqual(len(shown), 16)
        for scene in shown:
            with self.subTest(item=scene["id"]):
                self.assertIn(f"### {scene['id']}. {scene['question']}\n", source)

    def test_missing_answer_is_refused(self) -> None:
        with mock.patch.object(script, "load_questions", return_value=load_questions()[:-1]):
            with self.assertRaisesRegex(ValueError, "항목이 다릅니다"):
                script.scenes()

    def test_basis_files_exist(self) -> None:
        self.assertEqual(script.missing_basis(), [])
        self.assertTrue(all(item.basis for item in script.ITEMS.values()))


class VoiceTests(unittest.TestCase):
    def test_every_line_has_its_own_recording(self) -> None:
        clips = script.load_clips()
        self.assertEqual({c["file"] for c in clips}, {p.name for p in script.VOICE.glob("*.ogg")})

    def test_changed_script_without_new_voice_is_refused(self) -> None:
        with mock.patch.object(script, "spoken", return_value=[*script.spoken()[:-1], "고친 문장"]):
            with self.assertRaisesRegex(ValueError, "다시 실행"):
                script.scenes()

    def test_speech_never_overlaps_and_stays_inside_its_scene(self) -> None:
        for scene in script.scenes():
            ends = [at + clip["seconds"] for at, clip in scene["voice"]]
            starts = [at for at, _ in scene["voice"][1:]] + [scene["dur"]]
            for end, following in zip(ends, starts, strict=True):
                with self.subTest(scene=scene["id"], end=end):
                    self.assertLessEqual(end + 0.3, following)


class TimingTests(unittest.TestCase):
    def test_question_is_read_out_before_the_answer_starts(self) -> None:
        for scene in script.scenes():
            if scene["question"]:
                at, clip = scene["voice"][0]
                with self.subTest(scene=scene["id"]):
                    self.assertLess(at + clip["seconds"], scene["q"] - CARD_SLIDE)
                    self.assertGreater(scene["lines"][0][0], scene["q"])

    def test_captions_stay_long_enough_to_read(self) -> None:
        for scene in script.scenes():
            starts = [at for at, _ in scene["lines"]] + [scene["dur"]]
            for (at, caption), following in zip(scene["lines"], starts[1:], strict=True):
                with self.subTest(caption=caption):
                    self.assertLessEqual(len(caption) / (following - at), READ_LIMIT)


class EvidenceTests(unittest.TestCase):
    """자막과 나레이션이 말하는 숫자를 실제 실행 결과와 견준다."""

    @classmethod
    def setUpClass(cls) -> None:
        cls.found = collect()

    def test_eight_commands_succeed(self) -> None:
        names = [run["line"].split()[1] for run in self.found["commands"]]
        self.assertEqual(set(names), {"add", "list", "search", "summary", "export", "import", "update", "delete"})
        self.assertEqual({run["code"] for run in self.found["commands"]}, {0})

    def test_data_survives_restart(self) -> None:
        listed, budget, categories = (run["out"] for run in self.found["restart"]["second"])
        self.assertIn("TX-000001", listed)
        self.assertEqual(budget, f"- {MONTH[1]}: 300000원")
        self.assertIn("- gym", categories)
        self.assertEqual(len(self.found["restart"]["files"]), 5)

    def test_category_in_use_is_blocked_then_moved(self) -> None:
        category = self.found["category"]
        self.assertEqual((category["blocked"]["code"], category["moved"]["code"]), (1, 0))
        self.assertEqual((category["before"]["tx"], category["after"]["tx"]), (["gym"] * 2, ["etc"] * 2))
        self.assertNotIn("gym", category["after"]["names"])

    def test_budget_messages(self) -> None:
        self.assertIn("260000원", self.found["budgets"]["spent"])
        messages = [row["lines"][1:] for row in self.found["budgets"]["rows"]]
        self.assertEqual(messages[0], [])
        self.assertTrue(messages[1][0].startswith("[주의]") and messages[2][0].startswith("[경고]"))
        self.assertEqual((len(self.found["budgets"]["stored"]), self.found["budgets"]["warn"]), (1, 80.0))

    def test_csv_round_trip_keeps_the_transaction(self) -> None:
        self.assertTrue(self.found["csv"]["same"])
        self.assertFalse(self.found["csv"]["bom"])
        self.assertEqual(self.found["csv"]["header"].split(","), self.found["csv"]["columns"])

    def test_errors_show_two_lines_without_trace(self) -> None:
        broken = self.found["broken"]
        for run in (broken["shown"], *broken["others"]):
            with self.subTest(line=run["line"]):
                self.assertRegex(run["err"], r"^\[오류\] .+\n\[힌트\] .+$")
        self.assertIn("Traceback", broken["bare"][0])
        self.assertNotIn(str(ROOT), json.dumps(self.found, ensure_ascii=False))

    def test_exit_codes(self) -> None:
        self.assertEqual([row["code"] for row in self.found["codes"]], [0, 1, 2, 3, 130])

    def test_module_layers_match_the_source(self) -> None:
        modules = self.found["modules"]
        placed = sorted([*COMMON, *(name for _, names in LAYERS for name in names)])
        self.assertEqual((placed, len(placed)), (modules["files"], 19))
        self.assertEqual(modules["upward"], [])

    def test_killed_update_never_leaves_a_broken_ledger(self) -> None:
        points = self.found["crashes"]["points"]
        self.assertEqual([p["amount"] for p in points], [12000, 12000, 99000])
        self.assertTrue(all(p["readable"] and p["count"] == 7 and p["died"] == 9 for p in points))
        self.assertTrue(self.found["crashes"]["next"].endswith("TX-000008"))

    def test_generator_reads_one_line_per_request(self) -> None:
        self.assertEqual([step["read"] for step in self.found["lazy"]["steps"]], [0, 1, 2, 3])

    def test_decorator_order_and_handler_count(self) -> None:
        decorators = self.found["decorators"]
        self.assertEqual((decorators["stack"][:2], decorators["main"][0]), (["@log_call", "@timed"], "@handle_errors"))
        self.assertEqual(decorators["handlers"], 20)

    def test_measured_values_support_the_narration(self) -> None:
        measured = self.found["measured"]
        self.assertLess(max(row["stream_kb"] for row in measured["ledger"]), 150)
        for before, after in zip(measured["ledger"], measured["ledger"][1:]):
            for key in ("list_s", "update_s"):
                with self.subTest(count=after["count"], key=key):
                    self.assertTrue(7 < after[key] / before[key] < 14)
        self.assertIn("19 source files", measured["mypy"]["app"])

    def test_broken_import_in_three_ways(self) -> None:
        runs = self.found["import"]
        self.assertEqual([(r["code"], r["before"], r["stored"]) for r in runs], [(0, 0, 3), (1, 0, 0), (0, 3, 3)])


class PageTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.pages = {path.name: html for path, html in build().items()}

    def test_saved_pages_are_up_to_date(self) -> None:
        pages = {HERE / name: html for name, html in self.pages.items()}
        self.assertEqual(outdated(pages), [], "python -m demo.evaluation.build 로 다시 만드세요.")

    def test_every_question_has_its_own_scene_and_sound(self) -> None:
        for question in load_questions():
            for table in ("BODY", "SOUND"):
                with self.subTest(item=question.id, table=table):
                    self.assertEqual(self.pages["stage.html"].count(f"{table}['{question.id}']="), 1)

    def test_player_links(self) -> None:
        for link in (
            '<a href="../player/index.html">시연 재생기</a>',
            '<a href="../video/index.html">가이드 영상</a>',
            'href="https://github.com/newids/codyssey-b2-1" aria-label="GitHub 저장소"',
            '<source src="evaluation.mp4" type="video/mp4">',
        ):
            with self.subTest(link=link):
                self.assertIn(link, self.pages["index.html"])


if __name__ == "__main__":
    unittest.main()
