import logging
import re
import uuid
from urllib.parse import urlsplit

import httpx
from fastapi import HTTPException

from ..config.settings import CameraSettings


logger = logging.getLogger(__name__)
SOURCE_NOT_FOUND = "Không tìm thấy luồng camera. Kiểm tra đường dẫn trong URL nguồn phát."


class CameraBridge:
    def __init__(self, settings: CameraSettings):
        self.settings = settings
        auth = (settings.go2rtc_username, settings.go2rtc_password) if settings.go2rtc_username else None
        self.client = httpx.AsyncClient(base_url=settings.go2rtc_url, auth=auth, timeout=12, trust_env=False)

    async def close(self):
        await self.client.aclose()

    async def call(self, method, path, **kwargs):
        try:
            response = await self.client.request(method, path, **kwargs)
            response.raise_for_status()
            return response
        except httpx.HTTPStatusError as error:
            detail = error.response.text[:2000]
            status = error.response.status_code
            lower = detail.strip().lower()
            if status == 500 and lower == "streams: 404 not found":
                # go2rtc wraps an upstream HTTP 404 in a 500 during camera probes.
                logger.debug("go2rtc %s %s: camera source returned 404", method, path)
                raise HTTPException(422, SOURCE_NOT_FOUND) from None
            safe = re.sub(r"(?i)([a-z][a-z0-9+.-]*://)[^/\s@]+@", r"\1***@", detail)
            safe = re.sub(r"(?i)(\b(?:password|passwd|token|api_key|credential)=)[^&\s\"']+", r"\1***", safe)
            logger.warning("go2rtc %s %s returned %s: %s", method, path, status, safe.strip())
            if status in (401, 403):
                raise HTTPException(503, "Dịch vụ go2rtc chưa được xác thực. Kiểm tra cấu hình tài khoản go2rtc trong backend.") from None
            if "timeout" in lower or "timed out" in lower:
                raise HTTPException(504, "Quá thời gian chờ mở camera. Kiểm tra kết nối mạng và ứng dụng phát luồng.") from None
            if "refused" in lower:
                raise HTTPException(502, "Camera từ chối kết nối. Kiểm tra cổng và bật phát luồng trong ứng dụng camera.") from None
            if "401" in lower or "unauthorized" in lower:
                raise HTTPException(422, "Camera yêu cầu tài khoản hoặc mật khẩu khác. Kiểm tra thông tin đăng nhập camera.") from None
            if "404" in lower or ("not found" in lower and "ffmpeg" not in lower):
                raise HTTPException(422, SOURCE_NOT_FOUND) from None
            if "ffmpeg" in lower and any(text in lower for text in ("not found", "cannot find", "executable file")):
                raise HTTPException(503, "FFmpeg chưa sẵn sàng. Khởi động backend bằng python run_cameras.py.") from None
            raise HTTPException(502, "Camera chưa cung cấp được video. Vui lòng kiểm tra nguồn phát.") from None
        except httpx.TimeoutException:
            raise HTTPException(504, "Quá thời gian chờ mở camera. Kiểm tra ứng dụng phát luồng và mạng giữa camera với máy backend.") from None
        except httpx.RequestError:
            raise HTTPException(503, "Không kết nối được go2rtc. Hãy khởi động backend bằng python run_cameras.py.") from None

    async def register(self, name, url):
        # PATCH creates or updates the runtime stream without writing credentials to YAML.
        await self.call("PATCH", "/api/streams", params={"name": name, "src": url})

    async def remove(self, name):
        await self.call("DELETE", "/api/streams", params={"src": name})

    async def probe(self, name):
        response = await self.call("GET", "/api/streams", params={"src": name, "video": "all"})
        info = response.json()
        medias = [str(m).upper() for producer in info.get("producers", []) for m in producer.get("medias", [])]
        if not medias:
            raise HTTPException(422, "Nguồn camera chưa cung cấp video. Kiểm tra IP, cổng, đường dẫn và tài khoản.")
        return any("H264" in media for media in medias)

    async def test(self, url):
        name = "test_" + uuid.uuid4().hex
        try:
            await self.register(name, url)
            await self.probe(name)
            # Check actual decoding, not only the presence of an advertised codec.
            await self.register(name + "_jpeg", f"ffmpeg:{name}#video=mjpeg")
            response = await self.call("GET", "/api/frame.jpeg", params={"src": name + "_jpeg"})
            if not response.content.startswith(b"\xff\xd8"):
                raise HTTPException(422, "Không giải mã được hình ảnh từ camera")
            return {"ok": True, "message": "Kết nối và giải mã hình ảnh thành công"}
        finally:
            try:
                await self.remove(name + "_jpeg")
                await self.remove(name)
            except HTTPException:
                pass

    async def prepare(self, camera_id, url):
        raw, browser = f"camera_{camera_id}", f"camera_{camera_id}_h264"
        await self.register(raw, url)
        compatible = await self.probe(raw)
        if not compatible:
            # Preserve live arrival times instead of interpreting JPEG's RTP clock as FPS.
            http_mjpeg = urlsplit(url).scheme in ("http", "https")
            source = url if http_mjpeg else raw
            options = "#input=mjpeg_live" if http_mjpeg else ""
            await self.register(browser, f"ffmpeg:{source}#video=h264{options}")
        return raw, raw if compatible else browser

    async def answer(self, name, sdp):
        response = await self.call("POST", "/api/webrtc", params={"src": name},
                                   content=sdp, headers={"Content-Type": "application/sdp"})
        return response.text
