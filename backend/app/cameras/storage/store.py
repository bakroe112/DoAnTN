from uuid import UUID

import httpx
from fastapi import HTTPException, Request

from ..config.settings import CameraSettings
from ..video.video_store import CameraVideoStore


CAMERA_COLUMNS = "id,group_id,name,source_type,enabled,created_at,updated_at"


class CameraStore:
    def __init__(self, settings: CameraSettings):
        self.settings = settings
        self.client = httpx.AsyncClient(timeout=15)
        self.videos = CameraVideoStore(self)

    async def close(self):
        await self.client.aclose()

    async def request(self, method, path, *, token=None, service=False, **kwargs):
        key = self.settings.service_key if service else self.settings.publishable_key
        headers = {"apikey": key, "Authorization": f"Bearer {token or key}"}
        headers.update(kwargs.pop("headers", {}))
        try:
            response = await self.client.request(method, f"{self.settings.supabase_url}{path}", headers=headers, **kwargs)
        except httpx.HTTPError:
            raise HTTPException(503, "Không thể kết nối cơ sở dữ liệu camera") from None
        if response.is_error:
            if response.status_code in (401, 403):
                raise HTTPException(response.status_code, "Bạn không có quyền truy cập camera này")
            # Never return PostgREST bodies: they can contain source ciphertext or SQL details.
            raise HTTPException(503, "Không thể đọc/ghi dữ liệu camera. Kiểm tra migration và cấu hình backend.")
        return response.json() if response.content else None

    async def user(self, token):
        return await self.request("GET", "/auth/v1/user", token=token)

    async def rpc(self, name, data, *, token=None, service=False):
        return await self.request("POST", f"/rest/v1/rpc/{name}", json=data, token=token, service=service)

    async def authorize(self, group_id, token, owner=False):
        allowed = await self.rpc("camera_group_access", {"p_group_id": str(group_id), "p_owner": owner}, token=token)
        if not allowed:
            raise HTTPException(403, "Chỉ chủ nhóm được quản lý camera" if owner else "Bạn không còn quyền xem nhóm này")

    async def cameras(self, group_id, token):
        return await self.request("GET", "/rest/v1/care_group_cameras", token=token, params={
            "select": CAMERA_COLUMNS, "group_id": f"eq.{group_id}", "order": "created_at.asc,id.asc"})

    async def camera(self, camera_id, token):
        rows = await self.request("GET", "/rest/v1/care_group_cameras", token=token,
                                  params={"select": CAMERA_COLUMNS, "id": f"eq.{camera_id}"})
        if not rows:
            raise HTTPException(404, "Camera không tồn tại hoặc bạn không có quyền xem")
        return rows[0]

    async def events(self, group_id, token):
        return await self.request("GET", "/rest/v1/camera_detection_events", token=token, params={
            "select": "*", "group_id": f"eq.{group_id}", "order": "occurred_at.desc,id.desc", "limit": "100"})

    async def write_event(self, event):
        await self.rpc("record_camera_event", {"p_event": event}, service=True)


async def camera_identity(request: Request):
    store = request.app.state.camera_store
    if not store.settings.configured:
        raise HTTPException(503, "Backend camera chưa được cấu hình Supabase và CAMERA_SOURCE_KEY")
    bearer = request.headers.get("authorization", "")
    if not bearer.startswith("Bearer ") or not bearer[7:]:
        raise HTTPException(401, "Vui lòng đăng nhập để xem camera")
    token = bearer[7:]
    user = await store.user(token)
    identity = await store.rpc("community_identity", {}, token=token)
    if not identity or not identity.get("active"):
        raise HTTPException(403, "Tài khoản không hoạt động")
    try:
        UUID(user["id"])
    except (ValueError, KeyError, TypeError):
        raise HTTPException(401, "Phiên đăng nhập không hợp lệ") from None
    return store, token, user["id"]
