from contextlib import asynccontextmanager

from dotenv import load_dotenv
from fastapi import FastAPI

from app.cameras.api.router import router as camera_router
from app.cameras.config.settings import CameraSettings
from app.cameras.runtime.manager import CameraManager
from app.cameras.storage.store import CameraStore
from app.cameras.stream.bridge import CameraBridge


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

app.include_router(camera_router)
