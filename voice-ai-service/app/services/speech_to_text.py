import os
import tempfile
from typing import Optional

from app.config import settings
from app.models.model_manager import model_manager

LANG_CODE_MAP = {
    "en-IN": "en",
    "hi-IN": "hi",
    "kn-IN": "kn",
    "en": "en",
    "hi": "hi",
    "kn": "kn",
}


def transcribe_audio_bytes(audio_bytes: bytes, language: Optional[str] = None) -> dict:
    """Optional CPU STT using faster-whisper (lazy-loaded on first call)."""
    model = model_manager.get_whisper_model(
        settings.WHISPER_MODEL_SIZE,
        settings.WHISPER_MODEL_DIR,
    )
    whisper_lang = LANG_CODE_MAP.get(language or "", None)

    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp.write(audio_bytes)
        tmp_path = tmp.name

    try:
        segments, info = model.transcribe(
            tmp_path,
            language=whisper_lang,
            beam_size=1,
            vad_filter=True,
        )
        text = " ".join(seg.text.strip() for seg in segments if seg.text).strip()
        return {
            "text": text,
            "language": info.language,
            "languageProbability": round(float(info.language_probability), 3),
        }
    finally:
        if os.path.exists(tmp_path):
            os.remove(tmp_path)
