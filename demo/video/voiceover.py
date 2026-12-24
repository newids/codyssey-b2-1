"""모션 그래픽 영상의 한국어 나레이션 대본과 음성 생성기. codyssey-b5-1의 방식을 따른다.

    python demo/video/voiceover.py      # demo/video/voice/ 를 다시 만든다 (pip install supertonic, ffmpeg 필요)

음성은 공개 모델 Supertonic 3(OpenRAIL-M)으로 만든 AI 음성이다. 처음 실행할 때 모델(약 400MB)을 받는다.
만든 음성은 저장소에 두므로, 대본을 고칠 때만 다시 실행하면 된다. 고친 문장만 새로 만든다.
"""

import json
import os
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
VOICE_DIR = os.path.join(HERE, "voice")
MANIFEST = os.path.join(VOICE_DIR, "clips.json")
VOICE = "F1"
SPEED = 1.08
STEPS = 10
MIN_GAP = 0.15  # 문장 사이에 두는 최소 간격(초)

# (장면, 장면 안에서 시작하는 시각, 읽을 문장). 영어와 숫자는 소리 나는 대로 적는다.
SCRIPT = (
    ("소개", 0.9, "터미널에서 쓰는 용돈 기입장입니다."),
    ("소개", 5.3, "만든 과정과 결과를 차례로 보여 드립니다."),
    ("순서", 0.5, "아래 계층부터 아홉 단계로 나눠 만들었습니다."),
    ("순서", 3.9, "한 단계가 끝날 때마다 실행해서 확인했습니다."),
    ("순서", 7.2, "파이썬 표준 라이브러리만 썼습니다."),
    ("입력", 0.4, "없는 날짜를 넣어 보겠습니다."),
    ("입력", 2.8, "이유와 힌트를 알려 주고, 날짜만 다시 묻습니다."),
    ("입력", 6.7, "여섯 항목이 모두 통과하면,"),
    ("입력", 9.3, "거래 하나가 파일의 한 줄이 됩니다."),
    ("읽기", 0.5, "최근 세 건을 보려고, 파일을 한 줄씩 읽습니다."),
    ("읽기", 4.4, "더 최근 거래가 나오면, 가장 오래된 것을 뺍니다."),
    ("읽기", 9.6, "삼십만 건을 읽어도, 메모리는 백사십칠 킬로바이트면 됩니다."),
    ("저장", 0.5, "점심값을 만 팔천 원으로 고칩니다."),
    ("저장", 3.1, "새 내용은 먼저 임시 파일에 적습니다."),
    ("저장", 5.8, "다 쓴 뒤에 원본과 한 번에 바꿉니다."),
    ("저장", 8.6, "도중에 멈춰도, 온전한 파일 하나는 남습니다."),
    ("구조", 0.4, "모듈 열아홉 개가 모여 프로그램 하나가 됩니다."),
    ("구조", 4.6, "화면, 규칙, 파일을 나눠 서로 덜 얽히게 했습니다."),
    ("결과", 0.4, "시연 명령을 실제로 실행합니다."),
    ("결과", 4.9, "지출이 예산을 넘자 경고가 나옵니다."),
    ("결과", 8.9, "금액과 메모만 골라 고칩니다."),
    ("결과", 12.0, "없는 거래를 지우려 하면, 힌트를 알려 줍니다."),
    ("결과", 15.0, "중복된 행은 건너뜁니다."),
    ("결과", 17.3, "모든 출력이 가이드와 같습니다."),
    ("둘러보기", 0.4, "시연을 마친 장부를 가까이서 봅니다."),
    ("둘러보기", 3.0, "거래는 한 줄에 하나씩 쌓여 있습니다."),
    ("둘러보기", 5.7, "예산과 카테고리는 다른 파일에 둡니다."),
    ("둘러보기", 8.6, "마지막 번호도 적어 둬서, 지운 번호를 다시 쓰지 않습니다."),
    ("요약", 0.4, "용돈 기입장은 틀린 값을 되묻고,"),
    ("요약", 3.3, "예산을 넘으면 경고하고,"),
    ("요약", 6.3, "꺼도 거래를 기억합니다."),
    ("완성", 4.6, "직접 만든 용돈 기입장이 완성됐습니다."),
)


def load_clips():
    with open(MANIFEST, encoding="utf-8") as fh:
        return json.load(fh)["clips"]


def save_clips(clips):
    with open(MANIFEST, "w", encoding="utf-8") as fh:
        json.dump({"model": "supertonic-3", "clips": clips}, fh, ensure_ascii=False, indent=1)
        fh.write("\n")


def timeline(starts):
    """장면별 시작 시각을 받아 [(절대 시각, 음성 정보), ...]를 돌려준다. 말이 겹치면 오류를 낸다."""
    clips = load_clips()
    if [clip["text"] for clip in clips] != [text for _, _, text in SCRIPT]:
        raise ValueError("대본과 음성이 다릅니다. python demo/video/voiceover.py 를 다시 실행하세요.")
    placed = [(starts[scene] + at, clip) for (scene, at, _), clip in zip(SCRIPT, clips)]
    for (start, clip), (following, _) in zip(placed, placed[1:]):
        if start + clip["seconds"] + MIN_GAP > following:
            raise ValueError("나레이션이 겹칩니다({:.2f}초 부족): {}".format(
                start + clip["seconds"] + MIN_GAP - following, clip["text"]))
    return placed


def trim(wav, rate):
    """앞뒤의 조용한 부분을 잘라 시작 시각이 정확히 맞게 한다."""
    import numpy as np
    loud = np.flatnonzero(np.abs(wav) > 0.01 * np.abs(wav).max())
    return wav[max(0, loud[0] - rate // 50):loud[-1] + rate // 12]


def synthesize(tts, style, text, path):
    import numpy as np
    import soundfile
    wav, _ = tts.synthesize(text, voice_style=style, lang="ko", total_steps=STEPS, speed=SPEED)
    wav = trim(np.squeeze(wav), tts.sample_rate)
    with tempfile.TemporaryDirectory() as folder:
        source = os.path.join(folder, "clip.wav")
        soundfile.write(source, wav, tts.sample_rate)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", source, "-ac", "1", "-c:a", "libopus",
                        "-b:a", "48k", path], check=True)
    return round(len(wav) / tts.sample_rate, 3)


def main():
    from supertonic import TTS
    tts = TTS(model_dir=os.environ.get("SUPERTONIC_MODEL_DIR"))
    style = tts.get_voice_style(VOICE)
    os.makedirs(VOICE_DIR, exist_ok=True)
    made = load_clips() if os.path.exists(MANIFEST) else []
    clips = []
    for number, (_, _, text) in enumerate(SCRIPT, 1):
        clip = {"file": "{:02d}.ogg".format(number), "text": text, "voice": VOICE, "speed": SPEED}
        same = next((old for old in made if {**old, "seconds": 0} == {**clip, "seconds": 0}), None)
        clips.append(same or {**clip, "seconds": synthesize(tts, style, text, os.path.join(VOICE_DIR, clip["file"]))})
        save_clips(clips + made[len(clips):])  # 중간에 멈춰도 이어서 만들 수 있다
    save_clips(clips)
    print("{}: {}개, {:.1f}초".format(VOICE_DIR, len(clips), sum(clip["seconds"] for clip in clips)))


if __name__ == "__main__":
    sys.exit(main())
