import os
import time
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import JSONResponse, Response

from ..storage.store import camera_identity
from ..stream.sources import source_cipher, source_url
from .models import CreateCamera, TestCamera, UpdateCamera


router = APIRouter(prefix="/api", tags=["Cameras"])


def encrypt_source(source, settings):
    url = source_url(source, settings.allowed_networks)
    return source_cipher(settings.source_key).encrypt(url.encode()).decode()


@router.get("/cameras")
async def list_cameras(request: Request, group_id: UUID, identity=Depends(camera_identity)):
    store, token, _ = identity
    await store.authorize(group_id, token)
    rows = await store.cameras(group_id, token)
    manager = request.app.state.camera_manager
    return {"cameras": [{**row, **manager.status(row)} for row in rows],
            "warning": None if manager.healthy else "Dịch vụ camera đang khởi động hoặc chưa thể đồng bộ cấu hình"}


@router.post("/cameras", status_code=201)
async def create_camera(payload: CreateCamera, identity=Depends(camera_identity)):
    store, token, user_id = identity
    await store.authorize(payload.group_id, token, owner=True)
    name = payload.name.strip()
    if not name:
        raise HTTPException(422, "Tên camera không được để trống")
    row = await store.rpc("save_camera_config", {"p_actor": user_id, "p_group_id": str(payload.group_id),
        "p_camera_id": None, "p_name": name, "p_enabled": True, "p_source_type": payload.source.source_type,
        "p_encrypted_source": encrypt_source(payload.source, store.settings)}, service=True)
    return row


@router.post("/cameras/test")
async def test_camera(payload: TestCamera, request: Request, identity=Depends(camera_identity)):
    store, token, _ = identity
    await store.authorize(payload.group_id, token, owner=True)
    return await request.app.state.camera_bridge.test(source_url(payload.source, store.settings.allowed_networks))


@router.patch("/cameras/{camera_id}")
async def update_camera(camera_id: UUID, payload: UpdateCamera, identity=Depends(camera_identity)):
    store, token, user_id = identity
    camera = await store.camera(camera_id, token)
    await store.authorize(camera["group_id"], token, owner=True)
    if payload.name is not None and not payload.name.strip():
        raise HTTPException(422, "Tên camera không được để trống")
    return await store.rpc("save_camera_config", {
        "p_actor": user_id, "p_group_id": camera["group_id"], "p_camera_id": str(camera_id),
        "p_name": payload.name.strip() if payload.name is not None else camera["name"],
        "p_enabled": payload.enabled if payload.enabled is not None else camera["enabled"],
        "p_source_type": payload.source.source_type if payload.source else camera["source_type"],
        "p_encrypted_source": encrypt_source(payload.source, store.settings) if payload.source else None,
    }, service=True)


@router.delete("/cameras/{camera_id}", status_code=204)
async def delete_camera(camera_id: UUID, identity=Depends(camera_identity)):
    store, token, user_id = identity
    camera = await store.camera(camera_id, token)
    await store.authorize(camera["group_id"], token, owner=True)
    await store.rpc("delete_camera_config", {"p_actor": user_id, "p_camera_id": str(camera_id)}, service=True)
    return Response(status_code=204)


@router.get("/camera-events")
async def list_events(group_id: UUID, identity=Depends(camera_identity)):
    store, token, _ = identity
    await store.authorize(group_id, token)
    return {"events": await store.events(group_id, token)}


@router.get("/camera-events/{event_id}/video")
async def event_video(event_id: UUID, identity=Depends(camera_identity)):
    store, token, _ = identity
    event = await store.videos.event(event_id, token)
    await store.authorize(event["group_id"], token)
    return JSONResponse(await store.videos.url(event, token), headers={"Cache-Control": "no-store"})


@router.get("/cameras/{camera_id}/webrtc")
async def connection_config(camera_id: UUID, identity=Depends(camera_identity)):
    store, token, _ = identity
    camera = await store.camera(camera_id, token)
    await store.authorize(camera["group_id"], token)
    if not camera["enabled"]:
        raise HTTPException(409, "Camera đang tắt")
    ice = [{"urls": "stun:stun.l.google.com:19302"}]
    urls = [url.strip() for url in os.getenv("CAMERA_TURN_URLS", "").split(",") if url.strip()]
    if urls:
        ice.append({"urls": urls, "username": os.getenv("CAMERA_TURN_USERNAME", ""),
                    "credential": os.getenv("CAMERA_TURN_CREDENTIAL", "")})
    return {"iceServers": ice}


@router.get("/cameras/{camera_id}/detections")
async def live_detections(camera_id: UUID, request: Request, identity=Depends(camera_identity)):
    store, token, _ = identity
    camera = await store.camera(camera_id, token)
    await store.authorize(camera["group_id"], token)
    if not camera["enabled"]:
        raise HTTPException(409, "Camera đang tắt")
    worker = request.app.state.camera_manager.workers.get(str(camera_id))
    payload = worker.detection_snapshot() if worker else {
        "status": "starting", "message": "Đang khởi động nhận diện", "age_seconds": None, "tracks": []}
    return JSONResponse(payload, headers={"Cache-Control": "no-store"})


@router.get("/cameras/{camera_id}/frame")
async def live_frame(camera_id: UUID, request: Request, identity=Depends(camera_identity)):
    store, token, _ = identity
    camera = await store.camera(camera_id, token)
    await store.authorize(camera["group_id"], token)
    if not camera["enabled"]:
        raise HTTPException(409, "Camera đang tắt")
    worker = request.app.state.camera_manager.workers.get(str(camera_id))
    frame = None
    if worker and worker.camera["updated_at"] == camera["updated_at"] and worker.video_buffer:
        frame = worker.video_buffer.latest_frame(time.monotonic())
    if frame is None:
        raise HTTPException(503, "Chưa có hình ảnh mới từ camera.")
    return Response(frame, media_type="image/jpeg", headers={"Cache-Control": "no-store"})


@router.post("/cameras/{camera_id}/webrtc")
async def exchange_sdp(camera_id: UUID, request: Request, identity=Depends(camera_identity)):
    store, token, _ = identity
    camera = await store.camera(camera_id, token)
    await store.authorize(camera["group_id"], token)
    if not camera["enabled"]:
        raise HTTPException(409, "Camera đang tắt")
    body = await request.body()
    if len(body) > 65536 or not body.startswith(b"v=0"):
        raise HTTPException(422, "SDP không hợp lệ")
    stream = request.app.state.camera_manager.streams.get(str(camera_id))
    if not stream:
        raise HTTPException(503, "Camera đang kết nối lại, vui lòng thử lại")
    answer = await request.app.state.camera_bridge.answer(stream, body)
    return Response(answer, media_type="application/sdp", headers={"Cache-Control": "no-store"})
