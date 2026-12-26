"""평가 답변 영상의 대본과 시간표. 평가 항목 하나가 장면 하나다.

질문 문장은 docs/04-evaluation-checklist.md 에서 그대로 읽는다. 답변은 docs/03, 04 를 따르되 코드와 다르면 코드를 따른다.
장면 길이와 답변이 나오는 시각은 저장된 음성 길이로 정한다. 읽을 말을 고치면 음성을 다시 만들어야 한다.

    python -m demo.evaluation.voice
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from .questions import ROOT, load_questions

VOICE = Path(__file__).with_name("voice")
LEAD, GAP, TAIL = 0.5, 0.45, 1.4  # 첫 말까지, 말과 말 사이, 마지막 말 뒤(초)
MIN_QUESTION, READ_SPEED = 4.6, 13  # 질문만 보여 주는 최소 시간, 1초에 읽는 글자 수


@dataclass(frozen=True)
class Line:
    caption: str
    spoken: str
    hold: float = 0.0  # 화면 연출이 말보다 길 때 필요한 시간(초)


@dataclass(frozen=True)
class Item:
    name: str
    ask: str
    basis: tuple[str, ...]
    lines: tuple[Line, ...]


INTRO = Item("소개", "", (), (
    Line("평가 항목 16개에 차례로 답합니다.", "비 이 다시 일, 용돈 기입장의 평가 항목 열여섯 개에 차례로 답합니다.", 6.2),
    Line("화면의 결과는 이 저장소의 코드를 실행해 얻은 값입니다.", "화면의 결과는, 이 저장소의 코드를 실행해 얻은 값입니다."),
))
OUTRO = Item("마무리", "", (), (
    Line("열여섯 항목 모두 코드와 실행 결과로 답했습니다.", "열여섯 항목 모두, 코드와 실행 결과로 답했습니다.", 4.4),
    Line("궁금한 항목은 플레이어에서 골라 다시 볼 수 있습니다.", "궁금한 항목은, 플레이어에서 골라 다시 볼 수 있습니다."),
))

# 영어와 숫자는 소리 나는 대로 적는다.
ITEMS: dict[str, Item] = {
    "1-1": Item("명령 8개", "일 다시 일. 여덟 가지 명령이 요구사항대로 동작하는가?",
        ("budget_app/cli.py", "budget_app/commands.py", "tests/test_cli.py"), (
        Line("명령 8개를 차례로 실행한 결과입니다. 모두 정상으로 끝났습니다.", "명령 여덟 개를 차례로 실행했습니다. 모두 정상으로 끝났습니다.", 5.4),
        Line("add는 하나씩 묻고, 나머지는 옵션으로 받습니다.", "거래 추가는 하나씩 묻고, 나머지는 옵션으로 받습니다."),
        Line("테스트도 같은 진입점을 불러 출력과 종료 코드를 확인합니다.", "테스트도 같은 진입점을 불러, 출력과 종료 코드를 확인합니다."))),
    "1-2": Item("재실행 후 유지", "일 다시 이. 다시 실행해도 데이터가 유지되는가?",
        ("budget_app/config.py", "budget_app/app.py", "tests/test_services.py"), (
        Line("첫 실행에서 저장 파일 5개를 자동으로 만듭니다.", "첫 실행에서, 저장 파일 다섯 개를 자동으로 만듭니다."),
        Line("거래, 카테고리, 예산을 서로 다른 파일에 적습니다.", "거래, 카테고리, 예산을 서로 다른 파일에 적습니다."),
        Line("프로그램이 끝나도 파일은 남습니다.", "프로그램이 끝나도, 파일은 남습니다."),
        Line("새로 실행한 프로그램이 같은 값을 읽었습니다.", "새로 실행한 프로그램이, 같은 값을 읽었습니다.", 3.6))),
    "1-3": Item("카테고리 삭제", "일 다시 삼. 카테고리 추가와 조회, 삭제가 정상 동작하는가?",
        ("budget_app/services.py", "budget_app/recurring.py", "tests/test_services.py"), (
        Line("gym 카테고리를 추가하고 거래 2건과 반복 규칙 1건에 썼습니다.", "짐 카테고리를 추가해, 거래 두 건과 반복 규칙 한 건에 썼습니다."),
        Line("쓰는 곳이 있으면 삭제를 막고, 몇 건인지 알려 줍니다.", "쓰는 곳이 있으면 삭제를 막고, 몇 건인지 알려 줍니다."),
        Line("대체 카테고리를 주면 규칙과 거래부터 옮깁니다.", "대체 카테고리를 주면, 규칙과 거래부터 옮깁니다.", 3.4),
        Line("카테고리는 마지막에 지웁니다. 중간에 멈춰도 갈 곳 잃은 거래가 없습니다.", "카테고리는 마지막에 지웁니다. 중간에 멈춰도, 갈 곳 잃은 거래가 없습니다."))),
    "1-4": Item("예산과 경고", "일 다시 사. 예산이 저장되고, 요약에 사용률과 초과 여부가 나오는가?",
        ("budget_app/stores.py", "budget_app/models.py", "budget_app/formatter.py"), (
        Line("1월 지출은 260,000원입니다. 예산만 바꿔 요약을 세 번 실행했습니다.", "일월 지출은 이십육만 원입니다. 예산만 바꿔, 요약을 세 번 실행했습니다."),
        Line("80%보다 적게 쓰면 사용률만 나옵니다.", "팔십 퍼센트보다 적게 쓰면, 사용률만 나옵니다."),
        Line("80% 이상이면 주의가 붙습니다.", "팔십 퍼센트 이상이면, 주의가 붙습니다."),
        Line("예산을 넘으면 초과한 금액을 경고합니다.", "예산을 넘으면, 초과한 금액을 경고합니다."),
        Line("같은 달을 세 번 저장해도 파일에는 마지막 예산 한 줄만 남습니다.", "같은 달을 세 번 저장해도, 파일에는 마지막 예산 한 줄만 남습니다."))),
    "1-5": Item("CSV 입출력", "일 다시 오. 가져오기와 내보내기가 정해진 CSV 형식으로 동작하는가?",
        ("budget_app/csv_io.py", "tests/test_services.py", "samples/import_sample.csv"), (
        Line("컬럼 6개를 상수 하나로 정해, 내보내기와 가져오기에 같이 씁니다.", "컬럼 여섯 개를 상수 하나로 정해, 내보내기와 가져오기에 같이 씁니다."),
        Line("쉼표와 따옴표가 든 메모도 한 칸으로 지켜집니다.", "쉼표와 따옴표가 든 메모도, 한 칸으로 지켜집니다."),
        Line("인코딩은 UTF-8입니다. 엑셀이 파일 앞에 붙이는 BOM도 읽습니다.", "인코딩은 유티에프 에잇입니다. 엑셀이 파일 앞에 붙이는 표시도 읽습니다."),
        Line("내보낸 파일을 다른 장부에 넣었더니 거래가 똑같았습니다.", "내보낸 파일을 다른 장부에 넣었더니, 거래가 똑같았습니다."))),
    "1-6": Item("오류 메시지", "일 다시 육. 오류가 나면, 스택트레이스 없이 메시지와 힌트를 보여 주는가?",
        ("budget_app/errors.py", "budget_app/decorators.py", "tests/test_cli.py"), (
        Line("저장 파일의 둘째 줄을 일부러 잘랐습니다.", "저장 파일의 둘째 줄을, 일부러 잘랐습니다."),
        Line("오류 처리를 떼고 실행하면 이런 스택트레이스가 나옵니다.", "오류 처리를 떼고 실행하면, 이런 스택트레이스가 나옵니다.", 3.6),
        Line("실제 프로그램은 원인과 해결 방법, 두 줄만 보여 줍니다.", "실제 프로그램은, 원인과 해결 방법 두 줄만 보여 줍니다."),
        Line("없는 파일이나 잘못된 금액도 같은 형식으로 알려 줍니다.", "없는 파일이나 잘못된 금액도, 같은 형식으로 알려 줍니다.", 4.2))),
    "1-7": Item("종료 코드", "일 다시 칠. 오류가 났을 때, 종료 코드가 영이 아닌지 확인할 수 있는가?",
        ("budget_app/errors.py", "budget_app/__main__.py", "tests/test_cli.py"), (
        Line("정상이면 0입니다.", "정상이면 영입니다."),
        Line("입력이나 데이터가 잘못되면 1, 명령 형식이 틀리면 2입니다.", "입력이나 데이터가 잘못되면 일, 명령 형식이 틀리면 이입니다."),
        Line("예상하지 못한 오류는 3, Ctrl+C로 멈추면 130입니다.", "예상하지 못한 오류는 삼, 컨트롤 씨로 멈추면 백삼십입니다."),
        Line("다섯 값 모두 실제 프로세스를 띄워 받은 결과입니다.", "다섯 값 모두, 실제 프로세스를 띄워 받은 결과입니다."))),
    "2-1": Item("모듈 분리", "이 다시 일. 모듈을 어떻게 나누고, 책임을 어떻게 정했는가?",
        ("budget_app/app.py", "docs/01-mission-guide.md", "docs/03-evaluation-answers.md"), (
        Line("파일 19개를 네 계층과 공통 모듈로 나눴습니다.", "파일 열아홉 개를, 네 계층과 공통 모듈로 나눴습니다.", 3.6),
        Line("계층 사이의 import는 위에서 아래로만 향합니다. 거꾸로 가는 것은 없습니다.", "계층 사이의 임포트는, 위에서 아래로만 향합니다. 거꾸로 가는 것은 없습니다."),
        Line("나눈 기준은 '무엇이 바뀔 때 어디만 고치면 되는가'입니다.", "나눈 기준은, 무엇이 바뀔 때 어디만 고치면 되는가입니다."),
        Line("출력 모양을 바꿀 때는 화면 계층을, 파일을 읽고 쓰는 방식은 저장 계층을 고칩니다.", "출력 모양을 바꿀 때는 화면 계층을, 파일을 읽고 쓰는 방식은 저장 계층을 고칩니다.", 5.0))),
    "2-2": Item("클래스 책임", "이 다시 이. 클래스의 책임 경계를 어떻게 정했는가?",
        ("budget_app/repository.py", "budget_app/services.py", "budget_app/app.py"), (
        Line("TransactionRepository는 거래 파일을 읽고 쓰는 일만 합니다.", "저장소 클래스는, 거래 파일을 읽고 쓰는 일만 합니다."),
        Line("BudgetService는 카테고리 확인, 집계, 삭제 규칙을 맡습니다.", "서비스 클래스는 카테고리 확인, 집계, 삭제 규칙을 맡습니다."),
        Line("경계는 '파일 형식을 아는가, 업무 규칙을 아는가'로 정했습니다.", "경계는, 파일 형식을 아는가, 업무 규칙을 아는가로 정했습니다."),
        Line("서비스는 저장소를 생성자로 받아, 테스트에서 바꿔 끼울 수 있습니다.", "서비스는 저장소를 생성자로 받아, 테스트에서 바꿔 끼울 수 있습니다."))),
    "2-3": Item("안전한 수정·삭제", "이 다시 삼. 파일을 고치고 지우는 일을 어떻게 안전하게 처리했는가?",
        ("budget_app/storage.py", "budget_app/repository.py", "tests/test_storage.py"), (
        Line("먼저 번호와 값을 검사합니다. 틀리면 파일을 건드리지 않습니다.", "먼저 번호와 값을 검사합니다. 틀리면 파일을 건드리지 않습니다."),
        Line("통과하면 임시 파일에 새로 쓰고, 원본과 한 번에 바꿉니다.", "통과하면 임시 파일에 새로 쓰고, 원본과 한 번에 바꿉니다."),
        Line("수정하는 도중에 프로그램을 세 번 강제로 죽여 봤습니다.", "수정하는 도중에, 프로그램을 세 번 강제로 죽여 봤습니다.", 5.0),
        Line("바꾸기 전이면 원본, 바꾼 뒤면 새 내용이 온전히 남았습니다.", "바꾸기 전이면 원본, 바꾼 뒤면 새 내용이 온전히 남았습니다."),
        Line("지운 번호는 다시 쓰지 않습니다. 7번을 지우면 다음은 8번입니다.", "지운 번호는 다시 쓰지 않습니다. 칠 번을 지우면, 다음은 팔 번입니다."))),
    "3-1": Item("제너레이터", "삼 다시 일. 제너레이터를 어떻게 구현했고, 왜 유리한가?",
        ("budget_app/storage.py", "budget_app/services.py", "tests/test_storage.py"), (
        Line("함수를 불러도 아직 한 줄도 읽지 않습니다.", "함수를 불러도, 아직 한 줄도 읽지 않습니다."),
        Line("하나를 요청할 때마다 한 줄을 읽어 내보내고 멈춥니다.", "하나를 요청할 때마다, 한 줄을 읽어 내보내고 멈춥니다.", 4.2),
        Line("list는 끝까지 읽지만 최신 N건만, search는 조건에 맞는 것만 들고 있습니다.", "목록은 끝까지 읽지만 최신 몇 건만, 검색은 조건에 맞는 것만 들고 있습니다."),
        Line("전부 읽으면 거래만큼 메모리가 늘지만, 스트리밍은 150KB를 넘지 않았습니다.", "전부 읽으면 거래만큼 메모리가 늘지만, 스트리밍은 백오십 킬로바이트를 넘지 않았습니다."))),
    "3-2": Item("데코레이터", "삼 다시 이. 데코레이터로 무엇을 분리했고, 왜 필요했는가?",
        ("budget_app/decorators.py", "budget_app/cli.py", "budget_app/services.py"), (
        Line("오류 처리, 실행 로그, 시간 측정을 함수 바깥으로 뺐습니다.", "오류 처리, 실행 로그, 시간 측정을 함수 바깥으로 뺐습니다.", 4.4),
        Line("함수 안에는 가계부 코드만 남습니다.", "함수 안에는, 가계부 코드만 남습니다."),
        Line("명령 처리 함수는 20개입니다. 하나라도 빠뜨리면 스택트레이스가 보입니다.", "명령 처리 함수는 스무 개입니다. 하나라도 빠뜨리면, 스택트레이스가 보입니다."),
        Line("그래서 오류 처리는 모두가 거쳐 가는 main 한 곳에 붙였습니다.", "그래서 오류 처리는, 모두가 거쳐 가는 메인 한 곳에 붙였습니다."))),
    "3-3": Item("타입 힌트", "삼 다시 삼. 타입 힌트의 이점을 코드로 어떻게 확인했는가?",
        ("budget_app/repository.py", "budget_app/services.py", "docs/03-evaluation-answers.md"), (
        Line("반환 타입만 읽어도 결과를 어떻게 써야 하는지 알 수 있습니다.", "반환 타입만 읽어도, 결과를 어떻게 써야 하는지 알 수 있습니다.", 4.6),
        Line("일부러 틀리게 쓴 코드를 mypy로 검사했습니다.", "일부러 틀리게 쓴 코드를, 타입 검사기로 검사했습니다."),
        Line("흐름에는 len을 쓸 수 없고, 없을 수도 있는 값은 먼저 확인하라고 합니다.", "흐름에는 길이를 물을 수 없고, 없을 수도 있는 값은 먼저 확인하라고 합니다.", 5.6),
        Line("실행하기 전에 실수를 찾습니다. 앱 코드 19개 파일은 오류가 0건입니다.", "실행하기 전에 실수를 찾습니다. 앱 코드 열아홉 개 파일은, 오류가 영 건입니다."))),
    "4-1": Item("JSONL과 CSV", "사 다시 일. 저장 형식으로 무엇을, 왜 골랐는가?",
        ("docs/03-evaluation-answers.md", "docs/01-mission-guide.md", "budget_app/storage.py"), (
        Line("같은 거래를 두 형식으로 적었습니다.", "같은 거래를, 두 형식으로 적었습니다."),
        Line("JSONL은 숫자와 태그 목록이 그대로 남습니다. CSV는 모두 문자열입니다.", "제이슨 라인은 숫자와 태그 목록이 그대로 남습니다. 씨에스브이는 모두 문자열입니다."),
        Line("대신 JSONL은 엑셀로 열기 불편합니다. CSV는 바로 열립니다.", "대신 제이슨 라인은 엑셀로 열기 불편합니다. 씨에스브이는 바로 열립니다."),
        Line("그래서 저장은 JSONL, 사람과 주고받는 파일은 CSV로 나눴습니다.", "그래서 저장은 제이슨 라인, 사람과 주고받는 파일은 씨에스브이로 나눴습니다."))),
    "4-2": Item("10만 건의 병목", "사 다시 이. 거래가 십만 건이면 어디가 병목이고, 어떻게 개선할 것인가?",
        ("docs/03-evaluation-answers.md", "budget_app/repository.py", "demo/evaluation/measured.json"), (
        Line("병목은 시간입니다. 거래가 10배면 시간도 10배쯤 걸립니다.", "병목은 시간입니다. 거래가 열 배면, 시간도 열 배쯤 걸립니다."),
        Line("list도 끝까지 읽고, update는 파일 전체를 읽어 다시 쓰기 때문입니다.", "목록도 끝까지 읽고, 수정은 파일 전체를 읽어 다시 쓰기 때문입니다."),
        Line("먼저 월별로 파일을 나눕니다. 2년 치라면 한 달 조회는 24분의 1만 읽습니다.", "먼저 월별로 파일을 나눕니다. 이 년 치라면, 한 달 조회는 이십사분의 일만 읽습니다."),
        Line("다음은 최신 거래부터 읽기, 더 커지면 SQLite입니다.", "다음은 최신 거래부터 읽기, 더 커지면 에스큐엘라이트입니다."),
        Line("고칠 곳은 대부분 저장 계층입니다. 위 계층은 저장소와 맞닿은 부분만 맞춥니다.", "고칠 곳은 대부분 저장 계층입니다. 위 계층은, 저장소와 맞닿은 부분만 맞춥니다."))),
    "4-3": Item("깨진 CSV 행", "사 다시 삼. CSV에 깨진 행이 섞이면, 어떻게 처리할 것인가?",
        ("budget_app/csv_io.py", "budget_app/commands.py", "tests/test_services.py"), (
        Line("5행 중 2행이 잘못된 파일입니다. 쓰기 전에 모든 행을 먼저 검사합니다.", "다섯 행 가운데, 두 행이 잘못된 파일입니다. 쓰기 전에, 모든 행을 먼저 검사합니다."),
        Line("기본은 부분 성공입니다. 3건을 넣고, 뺀 행의 번호와 이유를 알려 줍니다.", "기본은 부분 성공입니다. 세 건을 넣고, 뺀 행의 번호와 이유를 알려 줍니다."),
        Line("--strict를 붙이면 하나라도 틀렸을 때 아무것도 넣지 않습니다.", "엄격 모드에서는, 하나라도 틀리면 아무것도 넣지 않습니다."),
        Line("같은 파일을 다시 넣을 때는 --skip-duplicates가 이미 있는 거래를 건너뜁니다.", "같은 파일을 다시 넣을 때는, 중복 건너뛰기 옵션이 이미 있는 거래를 걸러 냅니다."))),
}


def spoken() -> list[str]:
    """영상에 나오는 순서대로 읽을 말."""
    every = (INTRO, *ITEMS.values(), OUTRO)
    return [text for item in every for text in ((item.ask,) if item.ask else ()) + tuple(line.spoken for line in item.lines)]


def load_clips() -> list[dict[str, Any]]:
    clips: list[dict[str, Any]] = json.loads((VOICE / "clips.json").read_text(encoding="utf-8"))["clips"]
    if [clip["text"] for clip in clips] != spoken():
        raise ValueError("대본과 음성이 다릅니다. python -m demo.evaluation.voice 를 다시 실행하세요.")
    return clips


def scenes() -> list[dict[str, Any]]:
    """장면마다 시작 시각(start), 답변이 시작되는 시각(q), 길이(dur), 자막 [시각, 글], 음성 [시각, 정보]."""
    clips = iter(load_clips())
    questions = {q.id: q for q in load_questions()}
    if list(questions) != list(ITEMS):
        raise ValueError("평가 항목 문서와 대본의 항목이 다릅니다.")
    result: list[dict[str, Any]] = []
    start = 0.0
    for key, item in (("intro", INTRO), *ITEMS.items(), ("outro", OUTRO)):
        question = questions.get(key)
        scene = _scene(key, item, question.text if question else "", question.group if question else "", clips)
        result.append({**scene, "start": round(start, 3)})
        start += scene["dur"]
    return result


def _scene(key: str, item: Item, question: str, group: str, clips: Any) -> dict[str, Any]:
    voice: list[list[Any]] = []
    begin = 0.0
    if question:
        asked = next(clips)
        voice.append([LEAD, asked])
        begin = max(MIN_QUESTION, LEAD + asked["seconds"] + 0.7, len(question) / READ_SPEED + 0.8)
    now, lines = begin + LEAD, []
    for line in item.lines:
        clip = next(clips)
        voice.append([round(now, 3), clip])
        lines.append([round(now, 3), line.caption])
        now += max(clip["seconds"] + GAP, len(line.caption) / READ_SPEED, line.hold)
    return {
        "id": key, "name": item.name, "group": group, "question": question, "q": round(begin, 3),
        "dur": round(now + TAIL, 3), "lines": lines, "voice": voice, "basis": list(item.basis),
    }


def missing_basis() -> list[str]:
    return [path for item in ITEMS.values() for path in item.basis if not (ROOT / path).exists()]
