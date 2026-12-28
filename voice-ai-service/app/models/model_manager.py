from typing import Any, Optional
import logging

logger = logging.getLogger("voice_ai.model_manager")


class ModelManager:
    """Lazy loader for optional local CPU models (faster-whisper / Indic-TTS).
    Prevents multiple large models from occupying RAM unnecessarily on 8GB laptops.
    """

    def __init__(self) -> None:
        self._whisper_model: Optional[Any] = None
        self._whisper_error: Optional[str] = None

    def get_whisper_model(self, model_size: str, download_root: str):
        if self._whisper_model is not None:
            return self._whisper_model
        if self._whisper_error:
            raise RuntimeError(self._whisper_error)

        try:
            from faster_whisper import WhisperModel  # type: ignore

            logger.info("Loading faster-whisper '%s' on CPU (int8)...", model_size)
            self._whisper_model = WhisperModel(
                model_size,
                device="cpu",
                compute_type="int8",
                download_root=download_root,
            )
            return self._whisper_model
        except ImportError as exc:
            self._whisper_error = (
                "faster-whisper is not installed. Uncomment it in requirements.txt if you need server-side STT."
            )
            raise RuntimeError(self._whisper_error) from exc
        except Exception as exc:
            self._whisper_error = f"Failed to load faster-whisper model: {exc}"
            raise RuntimeError(self._whisper_error) from exc

    def status(self) -> dict[str, Any]:
        return {
            "whisperLoaded": self._whisper_model is not None,
            "whisperError": self._whisper_error,
        }


model_manager = ModelManager()
