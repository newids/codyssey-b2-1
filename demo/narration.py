"""기록(Run)을 화면에 보여 줄 단계로 바꾼다. 단계마다 제목, 이유, 담당 함수를 붙인다."""

from __future__ import annotations

import json
from typing import Any

from .recorder import TRANSACTIONS, Event, Run

CLI, SERVICE, STORE, FILE = "CLI", "서비스", "저장소", "파일"
FILE_LABELS = {
    TRANSACTIONS: "거래",
    "categories.jsonl": "카테고리",
    "budgets.jsonl": "예산",
    "recurring.jsonl": "반복 규칙",
}
REJECT_WHY = "그 항목만 다시 묻습니다. 앞에서 통과한 값은 그대로 둡니다."

Step = dict[str, Any]


def narrate(run: Run) -> list[Step]:
    """명령 하나의 단계 목록. state 는 그 순간의 데이터 폴더, shown 은 터미널에 보일 조각 수다."""
    steps = [*_input_steps(run)]
    for event in run.events:
        if event["op"] == "ask":
            continue
        steps.append(_DESCRIBE[event["op"]](run, event))
    return steps


def _step(event: Event, layer: str, cap: str, why: str, src: str, **bench: Any) -> Step:
    return {
        "op": event["op"],
        "layer": layer,
        "cap": cap,
        "why": why,
        "src": src,
        "state": event["state"],
        "shown": event["shown"],
        **bench,
    }


def _input_steps(run: Run) -> list[Step]:
    asks = [event for event in run.events if event["op"] == "ask"]
    if not asks:
        return []
    steps, fields = [], {}
    for event, following in zip(asks, [*asks[1:], None]):
        label = event["label"].split("(")[0].rstrip(": ")
        fields = {**fields, label: event["value"]}
        if following is not None and following["again"] and following["label"] == event["label"]:
            step = _step(
                {**event, "op": "reject", "shown": following["shown"] - 2},
                CLI,
                f"{label} '{event['value']}' 거부",
                REJECT_WHY,
                "prompts.ask → validators" if label != "카테고리" else "prompts.ask → require_category",
                fields=list(fields.items()),
                bad=label,
            )
            steps.append(step)
    done = {**asks[-1], "op": "form"}
    why = "검증 함수를 통과한 값만 거래가 됩니다. 메모와 태그는 비워도 됩니다."
    return [*steps, _step(done, CLI, "여섯 항목을 차례로 입력", why, "prompts.ask", fields=list(fields.items()))]


def _init(run: Run, event: Event) -> Step:
    why = "폴더가 없으면 만들고, 카테고리가 비어 있으면 기본 6개를 채웁니다."
    return _step(event, FILE, "저장 파일 5개를 자동 생성", why, "app.create_app")


def _cats(run: Run, event: Event) -> Step:
    why = "categories.jsonl 을 한 줄씩 읽어 이름만 꺼냅니다."
    return _step(event, STORE, "등록된 카테고리를 읽기", why, "CategoryStore.names")


def _option(run: Run, name: str) -> str | None:
    argv = run.command.argv
    return argv[argv.index(name) + 1] if name in argv else None


def _scan(run: Run, event: Event) -> Step:
    action = " ".join(run.command.argv[1:3])
    ids, total = event["ids"], len(event["state"]["tx"])
    rows = {row[0]: row for row in event["state"]["tx"]}
    hits, layer = event.get("hits"), STORE
    if "find" in event:
        found = bool(hits)
        if not found:
            cap = f"{total}줄을 모두 읽어도 없음"
        elif len(ids) < total:
            cap = f"{total}줄 중 {len(ids)}줄만 읽고 찾음"
        else:
            cap = f"{total}번째 줄에서 찾음"
        why = (
            "id 는 하나뿐이므로 찾는 즉시 읽기를 멈춥니다."
            if found
            else "지운 id 입니다. 파일을 쓰기 전에 멈추므로 데이터는 그대로입니다."
        )
        src = "TransactionRepository.find_by_id"
    elif action.startswith("list"):
        cap = f"한 줄씩 읽으며 최신 {len(hits)}건만 남기기"
        why, src = "파일이 아무리 커도 메모리에는 N건만 있습니다.", "heapq.nlargest + iter_all"
    elif action.startswith("search"):
        cap = f"한 줄씩 읽으며 조건에 맞는 {len(hits)}건 고르기"
        why, src = "조건은 모두 만족해야 합니다. 결과만 최신순으로 정렬합니다.", "BudgetService.search"
    elif action.startswith("summary"):
        hits = [i for i in ids if rows[i][1].startswith(_option(run, "--month"))]
        cap = f"한 번 훑으며 {len(hits)}건을 더하기"
        why, src = "수입, 지출, 카테고리별 합계를 한 번에 모읍니다.", "BudgetService.summarize"
    elif action.startswith("category"):
        name = _option(run, "--name")
        hits = [i for i in ids if rows[i][3] == name]
        cap = f"'{name}' 카테고리를 쓰는 거래 {len(hits)}건 확인"
        why = "지우기 전에 이 카테고리를 쓰는 거래가 있는지 셉니다."
        src, layer = "BudgetService.remove_category", SERVICE
    elif action.startswith("export"):
        hits = [i for i in ids if rows[i][1].startswith(_option(run, "--month"))]
        cap = f"해당 월의 거래 {len(hits)}건 고르기"
        why, src = "전부 모으지 않고, 고른 거래를 바로 한 줄씩 씁니다.", "BudgetService.iter_matching"
    elif action.startswith("import"):
        cap = f"저장된 거래 {len(ids)}건을 비교 기준으로 읽기"
        why = "날짜, 타입, 카테고리, 금액, 메모가 모두 같으면 같은 거래로 봅니다."
        src, layer = "csv_io._stored_key_counts", SERVICE
        hits = ids
    else:
        hits = [i for i in ids if "recurring:" in rows[i][6]]
        cap = "이번 달에 이미 만든 내역이 있음" if hits else "이번 달에 만든 내역이 아직 없음"
        why = "거래에 붙은 recurring 태그로 중복 생성을 막습니다."
        src, layer = "RecurringService.apply", SERVICE
    return _step(event, layer, cap, why, src, ids=ids, hits=hits, compare=action.startswith("import"))


def _filter(run: Run, event: Event) -> Step:
    why = "찾은 거래는 지출(expense)입니다. --type income 과 맞지 않아 결과가 비었습니다."
    return _step(event, SERVICE, "찾은 한 건에 나머지 조건 적용", why, "SearchCriteria.matches", ids=[], hits=[])


def _reserve(run: Run, event: Event) -> Step:
    key, last = event["key"], event["value"]
    before = run.events[run.events.index(event) - 1]["state"] if run.events[0] is not event else None
    first = (before["meta"].get(key, 0) if before else last - 1) + 1
    prefix, width = ("RC", 4) if key == "recurring" else ("TX", 6)
    number = f"{prefix}-{first:0{width}d}" + (f" ~ {last}" if last > first else "")
    why = "번호를 먼저 저장합니다. 도중에 멈춰도 같은 id 가 두 번 나오지 않습니다."
    return _step(event, STORE, f"{number} 번호를 먼저 예약", why, "SequenceStore.set", number=number)


def _append(run: Run, event: Event) -> Step:
    name, count = event["file"], event["count"]
    why = "기존 줄은 건드리지 않습니다. JSONL 은 한 줄이 기록 하나입니다."
    return _step(
        event, FILE, f"{FILE_LABELS[name]} 파일 끝에 {count}줄 추가", why, "storage.append_jsonl",
        file=name, count=count, line=_last_line(event),
    )


def _last_line(event: Event) -> str:
    """방금 파일 끝에 붙은 줄. 상태에서 다시 만들지만 저장 형식과 같다."""
    state, name = event["state"], event["file"]
    if name == TRANSACTIONS:
        tx_id, date, type_, category, amount, memo, tags = state["tx"][-1]
        record = {
            "id": tx_id, "type": type_, "date": date, "amount": amount,
            "category": category, "memo": memo, "tags": tags.split(",") if tags else [],
        }
    elif name == "categories.jsonl":
        record = {"name": state["cats"][-1]}
    else:
        rule_id, day, category, amount, memo = state["rules"][-1]
        record = {"id": rule_id, "day": day, "category": category, "amount": amount, "memo": memo}
    return json.dumps(record, ensure_ascii=False)


def _tmp(run: Run, event: Event) -> Step:
    label = FILE_LABELS.get(event["file"])
    cap = f"새 {label or 'CSV'} 내용을 임시 파일에 전부 쓰기"
    why = (
        "원본은 아직 그대로입니다. 여기서 프로그램이 죽어도 잃는 것이 없습니다."
        if label
        else "다 쓰기 전에 멈추면 CSV 는 생기지 않습니다."
    )
    return _step(event, FILE, cap, why, "storage.atomic_open", file=event["file"], tmp=event["tmp"])


def _replace(run: Run, event: Event) -> Step:
    why = "파일은 예전 내용 아니면 새 내용, 둘 중 하나입니다. 반쯤 쓰인 파일은 없습니다."
    label = FILE_LABELS.get(event["file"])
    cap = f"{label} 파일을 새 파일로 한 번에 교체" if label else "임시 파일의 이름을 바꿔 CSV 완성"
    return _step(event, FILE, cap, why, "os.replace", file=event["file"])


def _sum(run: Run, event: Event) -> Step:
    result = event["sum"]
    over = result["expense"] - (result["budget"] or 0)
    cap = f"예산보다 {over:,}원 더 씀" if over > 0 else "예산 안에서 씀"
    why = "사용률이 80% 이상이면 [주의], 예산을 넘으면 [경고]를 출력합니다."
    return _step(event, SERVICE, cap, why, "formatter.format_summary", sum=result)


def _classify(run: Run, event: Event) -> Step:
    valid, invalid, duplicates = event["rows"]
    cap = f"CSV {sum(event['rows'])}행 중 {valid}행 등록, {invalid + duplicates}행 건너뜀"
    why = (
        "잘못된 행은 행 번호와 이유를 남기고 나머지는 등록합니다."
        if valid
        else "같은 파일을 다시 넣어도 거래가 늘어나지 않습니다."
    )
    return _step(event, SERVICE, cap, why, "csv_io._classify_rows", rows=event["rows"])


def _backup(run: Run, event: Event) -> Step:
    why = "시각을 이름으로 붙인 폴더에 복사합니다. 되돌릴 때는 파일을 다시 복사하면 됩니다."
    return _step(event, FILE, "데이터 파일 5개를 백업 폴더에 복사", why, "backup.create_backup")


def _file(run: Run, event: Event) -> Step:
    is_csv = event["file"].endswith(".csv")
    cap = "내보낸 CSV 확인" if is_csv else "저장 파일을 그대로 확인"
    why = (
        "쉼표가 든 태그는 큰따옴표로 감쌉니다. 이 파일은 그대로 다시 import 할 수 있습니다."
        if is_csv
        else "프로그램을 끝내도 데이터는 사람이 읽을 수 있는 글로 남아 있습니다."
    )
    return _step(event, FILE, cap, why, " ".join(run.command.argv[:1]), code=run.code)


def _out(run: Run, event: Event) -> Step:
    meaning = {0: "성공", 1: "데이터·입력 오류", 2: "명령 형식 오류"}[run.code]
    if run.code:
        cap, src = "원인과 해결 힌트를 출력", "decorators.handle_errors" if run.code == 1 else "cli.build_parser"
        why = f"스택트레이스 대신 두 줄로 알리고 종료 코드 {run.code}({meaning})로 끝냅니다."
    elif "--verbose" in run.command.argv:
        cap, src = "실행 로그와 결과를 출력", "@log_call, @timed"
        why = "로그와 시간 측정은 데코레이터가 맡아, 서비스 코드에는 관련 코드가 없습니다."
    else:
        cap, src = "결과를 출력", f"commands.{_handler(run)}"
        is_writing = any(e["op"] in ("append", "replace", "backup") for e in run.events)
        why = (
            "저장이 끝난 뒤에만 완료를 알립니다. 종료 코드는 0(성공)입니다."
            if is_writing
            else "조회는 파일을 바꾸지 않습니다. 종료 코드는 0(성공)입니다."
        )
    return _step(event, CLI, cap, why, src, code=run.code, meaning=meaning)


def _handler(run: Run) -> str:
    words = [word for word in run.command.argv[1:3] if not word.startswith("-")]
    return "cmd_" + "_".join(words)


_DESCRIBE = {
    "init": _init, "cats": _cats, "scan": _scan, "filter": _filter, "reserve": _reserve,
    "append": _append, "tmp": _tmp, "replace": _replace, "sum": _sum, "classify": _classify,
    "backup": _backup, "file": _file, "out": _out,
}  # fmt: skip
