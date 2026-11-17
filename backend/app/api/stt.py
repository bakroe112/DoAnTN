import os
import tempfile
from functools import lru_cache

from fastapi import APIRouter, File, HTTPException, UploadFile
from starlette.concurrency import run_in_threadpool

router = APIRouter(prefix="/api", tags=["STT"])


@lru_cache(maxsize=1)
def get_whisper_service():
    # Camera startup must not download/load the unrelated speech model.
    from app.services.stt.whisper import WhisperService
    return WhisperService()

MAX_AUDIO_SIZE = 15 * 1024 * 1024


@router.post("/stt")
async def speech_to_text(file: UploadFile = File(...)):
    audio_bytes = await file.read()

    if not audio_bytes:
        raise HTTPException(status_code=400, detail="Audio file is empty")

    if len(audio_bytes) > MAX_AUDIO_SIZE:
        raise HTTPException(status_code=413, detail="Audio file is too large")

    suffix = os.path.splitext(file.filename or "")[1].lower() or ".wav"

    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp_file:
        temp_file.write(audio_bytes)
        temp_path = temp_file.name

    try:
        text = await run_in_threadpool(lambda: get_whisper_service().transcribe(temp_path))
        return {"text": text}
    finally:
        if os.path.exists(temp_path):
            os.remove(temp_path)
