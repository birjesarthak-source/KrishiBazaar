# KrishiBazaar Voice AI Service (Optional)

Lightweight, optional FastAPI microservice providing **free neural Indian-language voices** (`edge-tts`) so **Kannada (`kn-IN`)**, **Hindi (`hi-IN`)**, and **English (`en-IN`)** speak clearly even on Windows/Chrome machines without OS Kannada voices installed. Also includes a lazy-loaded adapter for optional self-hosted `faster-whisper` STT.

## Default Neural Voices (Zero Local GPU Needed)
- **Kannada (`kn-IN`)**: `kn-IN-SapnaNeural` (alt: `kn-IN-GaganNeural`)
- **Hindi (`hi-IN`)**: `hi-IN-SwaraNeural` (alt: `hi-IN-MadhurNeural`)
- **English (`en-IN`)**: `en-IN-NeerjaNeural` (alt: `en-IN-PrabhatNeural`)

## Hardware & Memory Notes
- **`edge-tts` mode (default):** ~60–100 MB RAM, CPU-only, runs smoothly alongside Spring Boot + Vite on an AMD Ryzen 5 / 8 GB RAM laptop.
- **`faster-whisper` base (optional):** ~500 MB–1 GB RAM on CPU (`int8`). Do **not** deploy to a 512 MB free Render instance.
- **AI4Bharat Indic-TTS (optional):** Requires ~2–4 GB+ RAM per language model; kept as an opt-in future adapter.

## Local Setup (Windows PowerShell)
```powershell
cd D:\KrishiBazaar\voice-ai-service
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
.\.venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8090
```

Then in `D:\KrishiBazaar\client\.env.local`:
```env
VITE_VOICE_AI_URL=http://127.0.0.1:8090
```

## Endpoints
- `GET /health` — Service & model status check
- `POST /tts` — JSON `{ "text": "...", "language": "kn-IN", "rate": "-6%" }` → `audio/mpeg`
- `POST /stt` — Multipart `file` + optional `language` (requires `faster-whisper`)
