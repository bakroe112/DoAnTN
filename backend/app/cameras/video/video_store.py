from datetime import datetime, timedelta, timezone
from urllib.parse import quote

from fastapi import HTTPException


BUCKET = "camera-event-videos"


def video_path(event):
    return f"{event['group_id']}/{event['id']}.mp4"


class CameraVideoStore:
    def __init__(self, store):
        self.store = store

    async def event(self, event_id, token):
        rows = await self.store.request("GET", "/rest/v1/camera_detection_events", token=token,
                                        params={"select": "*", "id": f"eq.{event_id}"})
        if not rows:
            raise HTTPException(404, "Sự kiện không tồn tại hoặc bạn không có quyền xem")
        return rows[0]

    async def url(self, event, token):
        now = datetime.now(timezone.utc)
        expiry = event.get("video_expires_at")
        if event.get("video_status") == "expired" or (expiry and datetime.fromisoformat(expiry) <= now):
            raise HTTPException(410, "Video đã hết hạn lưu trữ")
        if event.get("video_status") == "pending":
            raise HTTPException(409, "Video đang được lưu, vui lòng thử lại sau")
        if event.get("video_status") != "ready" or not event.get("video_path"):
            raise HTTPException(404, "Không có video cho sự kiện này")
        if event["video_path"] != video_path(event):
            raise HTTPException(404, "Không tìm thấy video")
        seconds = max(1, min(300, int((datetime.fromisoformat(expiry) - now).total_seconds())))
        result = await self.store.request("POST", f"/storage/v1/object/sign/{BUCKET}/{quote(event['video_path'], safe='/')}",
                                          token=token, json={"expiresIn": seconds})
        signed = result.get("signedURL")
        if not isinstance(signed, str) or not signed.startswith("/object/sign/"):
            raise HTTPException(503, "Không thể tạo liên kết xem video")
        return {"url": f"{self.store.settings.supabase_url}/storage/v1{signed}",
                "expires_at": (now + timedelta(seconds=seconds)).isoformat()}

    async def upload(self, event, output):
        await self.store.request("POST", f"/storage/v1/object/{BUCKET}/{video_path(event)}", service=True,
                                 content=output.read_bytes(), headers={"Content-Type": "video/mp4", "x-upsert": "true"},
                                 timeout=60)

    async def finish(self, event_id, status, started=None, ended=None):
        return await self.store.rpc("finish_camera_event_video", {"p_id": event_id, "p_status": status,
                                    "p_started_at": started, "p_ended_at": ended}, service=True)

    async def remove(self, path):
        await self.store.request("DELETE", f"/storage/v1/object/{BUCKET}", service=True, json={"prefixes": [path]})

    async def recover(self, before):
        await self.store.request("PATCH", "/rest/v1/camera_detection_events", service=True,
                                 params={"video_status": "eq.pending", "occurred_at": f"lt.{before}"},
                                 json={"video_status": "failed"})

    async def cleanup(self):
        now = datetime.now(timezone.utc).isoformat()
        await self.store.request("PATCH", "/rest/v1/camera_detection_events", service=True,
                                 params={"video_expires_at": f"lte.{now}", "video_status": "in.(pending,ready,failed)"},
                                 json={"video_status": "expired"})
        # SQL only locates objects; bytes are always removed through the Storage API.
        for _ in range(100):
            rows = await self.store.rpc("camera_video_cleanup_candidates", {}, service=True)
            if not rows:
                break
            for row in rows:
                await self.remove(row["path"])
                if row["event_id"]:
                    await self.store.request("PATCH", "/rest/v1/camera_detection_events", service=True,
                                             params={"id": f"eq.{row['event_id']}", "video_path": f"eq.{row['path']}"},
                                             json={"video_path": None})
