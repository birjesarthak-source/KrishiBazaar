from typing import Optional

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel, Field

from app.config import settings
from app.models.model_manager import model_manager
from app.services.speech_to_text import transcribe_audio_bytes
from app.services.text_to_speech import synthesize_speech

app = FastAPI(
    title="KrishiBazaar Voice AI Service",
    description="Optional lightweight TTS/STT microservice for Kannada, Hindi, and English.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


class TtsRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=2000)
    language: str = Field(default="kn-IN")
    voice: Optional[str] = None
    rate: str = Field(default="-6%")


@app.get("/health")
def health():
    return {
        "status": "ok",
        "ttsProvider": settings.TTS_PROVIDER,
        "sttProvider": settings.STT_PROVIDER,
        "voices": settings.EDGE_VOICES,
        "models": model_manager.status(),
    }


@app.post("/tts")
async def text_to_speech(req: TtsRequest):
    text = req.text.strip()
    if not text:
        raise HTTPException(status_code=400, detail="Text must not be empty.")
    try:
        audio_bytes, media_type, voice_used = await synthesize_speech(
            text=text,
            language=req.language,
            voice=req.voice,
            rate=req.rate,
        )
        return Response(
            content=audio_bytes,
            media_type=media_type,
            headers={"X-Voice-Used": voice_used, "Cache-Control": "no-store"},
        )
    except Exception as exc:
        raise HTTPException(status_code=503, detail=str(exc))


@app.post("/stt")
async def speech_to_text(
    file: UploadFile = File(...),
    language: Optional[str] = Form(default=None),
):
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="Audio file is empty.")
    try:
        result = transcribe_audio_bytes(data, language=language)
        return {"success": True, **result}
    except Exception as exc:
        raise HTTPException(status_code=503, detail=str(exc))
