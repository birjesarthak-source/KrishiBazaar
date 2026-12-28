import os


class Settings:
    """Configuration for optional self-hosted voice-ai-service."""

    HOST: str = os.getenv("VOICE_AI_HOST", "127.0.0.1")
    PORT: int = int(os.getenv("VOICE_AI_PORT", "8090"))
    TTS_PROVIDER: str = os.getenv("TTS_PROVIDER", "edge-tts")  # edge-tts | indic-tts
    STT_PROVIDER: str = os.getenv("STT_PROVIDER", "faster-whisper")
    WHISPER_MODEL_SIZE: str = os.getenv("WHISPER_MODEL_SIZE", "base")
    WHISPER_MODEL_DIR: str = os.getenv("WHISPER_MODEL_DIR", "./models/whisper")
    INDIC_TTS_MODEL_DIR: str = os.getenv("INDIC_TTS_MODEL_DIR", "./models/indic-tts")
    ALLOWED_ORIGINS: list[str] = [
        o.strip()
        for o in os.getenv(
            "VOICE_AI_CORS_ORIGINS",
            "http://localhost:3000,http://127.0.0.1:3000,http://localhost:5173",
        ).split(",")
        if o.strip()
    ]

    EDGE_VOICES: dict[str, str] = {
        "kn-IN": os.getenv("EDGE_VOICE_KN", "kn-IN-SapnaNeural"),
        "hi-IN": os.getenv("EDGE_VOICE_HI", "hi-IN-SwaraNeural"),
        "en-IN": os.getenv("EDGE_VOICE_EN", "en-IN-NeerjaNeural"),
    }


settings = Settings()
