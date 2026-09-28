# Chuyển âm thanh thành văn bản
from faster_whisper import WhisperModel

model_size = "turbo"

class WhisperService:
    def __init__(self):
        self.model = WhisperModel(model_size, device="cpu", compute_type="int8")

    def transcribe(self, audio_path: str) -> str:
        segments, info = self.model.transcribe(
            audio_path,
            language="vi",
            beam_size=1,
            temperature=0,
            vad_filter=True,
            condition_on_previous_text=False,
        )

        text = " ".join(segment.text.strip() for segment in segments if segment.text.strip())
        return text.strip()
