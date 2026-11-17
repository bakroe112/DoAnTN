"""Windows: venv/Scripts/python.exe run_cameras.py [--download] [--go2rtc-only]."""
import argparse
import hashlib
import io
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
from threading import Thread
import time
import urllib.request
import zipfile

import httpx
from dotenv import load_dotenv


VERSION = "v1.9.15"
ROOT = Path(__file__).resolve().parent
RUNTIME = ROOT / ".camera-runtime"


def download_go2rtc():
    if sys.platform != "win32":
        raise SystemExit("Set GO2RTC_BIN to a go2rtc v1.9.15 binary for this platform.")
    request = urllib.request.Request(f"https://api.github.com/repos/AlexxIT/go2rtc/releases/tags/{VERSION}",
                                     headers={"Accept": "application/vnd.github+json", "User-Agent": "ElderCare-Camera-Setup"})
    with urllib.request.urlopen(request, timeout=30) as response:
        release = json.load(response)
    asset = next(asset for asset in release["assets"] if asset["name"] == "go2rtc_win64.zip")
    with urllib.request.urlopen(asset["browser_download_url"], timeout=60) as response:
        archive = response.read()
    digest = asset.get("digest")
    if not digest or digest != "sha256:" + hashlib.sha256(archive).hexdigest():
        raise SystemExit("Cannot verify the official go2rtc release checksum.")
    RUNTIME.mkdir(exist_ok=True)
    with zipfile.ZipFile(io.BytesIO(archive)) as zipped:
        binary = next(name for name in zipped.namelist() if Path(name).name == "go2rtc.exe")
        (RUNTIME / "go2rtc.exe").write_bytes(zipped.read(binary))


def write_config():
    import imageio_ffmpeg
    from urllib.parse import urlsplit
    api = urlsplit(os.getenv("GO2RTC_API_URL", "http://127.0.0.1:1984"))
    rtsp = urlsplit(os.getenv("GO2RTC_RTSP_URL", "rtsp://127.0.0.1:8554"))
    if api.hostname not in ("127.0.0.1", "localhost") or rtsp.hostname not in ("127.0.0.1", "localhost"):
        raise SystemExit("The native launcher binds go2rtc API and RTSP to loopback only.")
    ice = [{"urls": ["stun:stun.l.google.com:19302"]}]
    turn = [url.strip() for url in os.getenv("CAMERA_TURN_URLS", "").split(",") if url.strip()]
    if turn:
        ice.append({"urls": turn, "username": os.getenv("CAMERA_TURN_USERNAME", ""),
                    "credential": os.getenv("CAMERA_TURN_CREDENTIAL", "")})
    config = {
        "api": {"listen": f"127.0.0.1:{api.port or 1984}", "username": os.getenv("GO2RTC_USERNAME", ""),
                "password": os.getenv("GO2RTC_PASSWORD", ""), "local_auth": True},
        "rtsp": {"listen": f"127.0.0.1:{rtsp.port or 8554}"},
        "webrtc": {"listen": os.getenv("CAMERA_WEBRTC_LISTEN", ":8555"), "ice_servers": ice,
                   "candidates": [v.strip() for v in os.getenv("CAMERA_WEBRTC_CANDIDATES", "stun:8555").split(",") if v.strip()]},
        "ffmpeg": {
            "bin": imageio_ffmpeg.get_ffmpeg_exe(),
            # MJPEG over RTSP may advertise its 90 kHz clock as FPS. Bound encoder output.
            "h264": "-c:v libx264 -r 15 -g 30 -profile:v high -level:v 4.1 -preset:v superfast -tune:v zerolatency -pix_fmt:v yuv420p",
            "mjpeg_live": "-fflags nobuffer -flags low_delay -rw_timeout 5000000 -use_wallclock_as_timestamps 1 -i {input}",
        },
        "streams": {},
        "log": {"level": "error"},
    }
    RUNTIME.mkdir(exist_ok=True)
    path = RUNTIME / "go2rtc.json"
    path.write_text(json.dumps(config), encoding="utf-8")
    return path


def redact_log(line):
    line = re.sub(r"(?i)([a-z][a-z0-9+.-]*://)[^/\s@]+@", r"\1***@", line)
    return re.sub(r"(?i)(\b(?:password|passwd|token|api_key|credential)=)[^&\s\"']+", r"\1***", line)


def start_child(name, command):
    child = subprocess.Popen(
        command, creationflags=subprocess.CREATE_NO_WINDOW if sys.platform == "win32" else 0,
        stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
        text=True, encoding="utf-8", errors="replace", bufsize=1,
        env={**os.environ, "PYTHONIOENCODING": "utf-8", "PYTHONUNBUFFERED": "1"},
    )

    def forward():
        with child.stdout:
            for line in child.stdout:
                print(f"[{name}] {redact_log(line.rstrip())}", flush=True)

    Thread(target=forward, name=f"log-{name}", daemon=True).start()
    return child


def wait_ready(name, child, url, *, auth=None, timeout=30):
    deadline = time.monotonic() + timeout
    with httpx.Client(timeout=1, auth=auth, trust_env=False) as client:
        while time.monotonic() < deadline:
            code = child.poll()
            if code is not None:
                raise RuntimeError(f"{name} đã dừng (mã {code}). Xem log phía trên; có thể cổng đang được sử dụng.")
            try:
                if client.get(url).is_success:
                    return
            except httpx.HTTPError:
                pass
            time.sleep(.25)
    raise RuntimeError(f"{name} chưa sẵn sàng sau {timeout} giây. Xem log phía trên.")


def stop_child(child):
    if child is not None and child.poll() is None:
        child.terminate()
        try:
            child.wait(timeout=20)
        except subprocess.TimeoutExpired:
            child.kill()
            child.wait(timeout=5)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--download", action="store_true", help="Download the pinned official go2rtc Windows release")
    parser.add_argument("--go2rtc-only", action="store_true", help="Run only the media gateway")
    args = parser.parse_args()
    os.chdir(ROOT)
    load_dotenv(ROOT / ".env")
    print("[Camera] Đang chuẩn bị go2rtc và FastAPI...", flush=True)
    if args.download:
        print(f"[Camera] Đang tải và xác minh go2rtc {VERSION}...", flush=True)
        download_go2rtc()
    binary = os.getenv("GO2RTC_BIN") or shutil.which("go2rtc") or str(RUNTIME / "go2rtc.exe")
    if not Path(binary).is_file():
        raise SystemExit("go2rtc is missing. Run again with --download, or set GO2RTC_BIN.")
    config = write_config()
    os.environ.setdefault("YOLO_CONFIG_DIR", str(RUNTIME / "ultralytics"))
    (Path(os.environ["YOLO_CONFIG_DIR"]) / "Ultralytics").mkdir(parents=True, exist_ok=True)
    gateway = None
    api = None
    try:
        print("[Camera] Đang khởi động go2rtc...", flush=True)
        gateway = start_child("go2rtc", [binary, "-config", str(config)])
        api_url = os.getenv("GO2RTC_API_URL", "http://127.0.0.1:1984").rstrip("/")
        auth = (os.getenv("GO2RTC_USERNAME", ""), os.getenv("GO2RTC_PASSWORD", "")) if os.getenv("GO2RTC_USERNAME") else None
        wait_ready("go2rtc", gateway, api_url + "/api/streams", auth=auth)
        print("[Camera] go2rtc đã sẵn sàng.", flush=True)
        if args.go2rtc_only:
            print("[Camera] Gateway đang chạy. Nhấn Ctrl+C để dừng.", flush=True)
            gateway.wait()
        else:
            print("[Camera] Đang khởi động FastAPI...", flush=True)
            api = start_child("FastAPI", [sys.executable, "-u", "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000", "--workers", "1"])
            wait_ready("FastAPI", api, "http://127.0.0.1:8000/openapi.json")
            print("[Camera] Backend đã sẵn sàng: http://127.0.0.1:8000/docs", flush=True)
            print("[Camera] Giữ terminal này mở. Nhấn Ctrl+C để dừng.", flush=True)
            while gateway.poll() is None and api.poll() is None:
                try:
                    api.wait(timeout=1)
                except subprocess.TimeoutExpired:
                    pass
            raise RuntimeError("Một dịch vụ camera đã dừng. Xem log phía trên.")
    except KeyboardInterrupt:
        print("\n[Camera] Đang dừng các dịch vụ...", flush=True)
    except RuntimeError as error:
        print(f"[Camera] Lỗi: {error}", file=sys.stderr, flush=True)
        return 1
    finally:
        for child in (api, gateway):
            stop_child(child)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
