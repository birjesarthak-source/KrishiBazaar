import io
from typing import Optional

from app.config import settings


def resolve_voice(language: str, requested_voice: Optional[str] = None) -> str:
    if requested_voice:
        return requested_voice
    if language in settings.EDGE_VOICES:
        return settings.EDGE_VOICES[language]
    base = (language or "en-IN").split("-")[0].lower()
    if base == "kn":
        return settings.EDGE_VOICES["kn-IN"]
    if base == "hi":
        return settings.EDGE_VOICES["hi-IN"]
    return settings.EDGE_VOICES["en-IN"]


async def synthesize_speech(
    text: str,
    language: str = "kn-IN",
    voice: Optional[str] = None,
    rate: str = "-6%",
) -> tuple[bytes, str, str]:
    """Synthesizes speech audio (MP3 bytes).
    Default lightweight provider: edge-tts (free neural voices incl. kn-IN-SapnaNeural,
    hi-IN-SwaraNeural, en-IN-NeerjaNeural).
    Returns: (audio_bytes, media_type, voice_used)
    """
    provider = settings.TTS_PROVIDER.lower().strip()

    if provider == "indic-tts":
        raise RuntimeError(
            "AI4Bharat Indic-TTS adapter is optional and not preloaded on 8GB RAM laptops. "
            "Set TTS_PROVIDER=edge-tts (default) or install local Indic-TTS models under "
            f"{settings.INDIC_TTS_MODEL_DIR}."
        )

    import edge_tts

    selected_voice = resolve_voice(language, voice)
    safe_rate = rate if (rate.startswith("+") or rate.startswith("-")) and rate.endswith("%") else "+0%"

    communicate = edge_tts.Communicate(text=text, voice=selected_voice, rate=safe_rate)
    buffer = io.BytesIO()
    async for chunk in communicate.stream():
        if chunk.get("type") == "audio":
            buffer.write(chunk["data"])

    audio = buffer.getvalue()
    if not audio:
        raise RuntimeError(f"No audio returned by edge-tts for voice {selected_voice}.")
    return audio, "audio/mpeg", selected_voice
