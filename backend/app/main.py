from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI

from app.cameras.bridge import CameraBridge
from app.cameras.manager import CameraManager
from app.cameras.router import router as camera_router
from app.cameras.settings import CameraSettings
from app.cameras.store import CameraStore

from app.api.stt import router as stt_router


@asynccontextmanager
async def lifespan(app: FastAPI):
    load_dotenv()
    settings = CameraSettings.load()
    store, bridge = CameraStore(settings), CameraBridge(settings)
    manager = CameraManager(store, bridge)
    app.state.camera_store, app.state.camera_bridge, app.state.camera_manager = store, bridge, manager
    manager.start()
    try:
        yield
    finally:
        await manager.close()
        await store.close()
        await bridge.close()


app = FastAPI(lifespan=lifespan)

app.include_router(stt_router)
app.include_router(camera_router)
