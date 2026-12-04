from dataclasses import dataclass
import os
from pathlib import Path


@dataclass(frozen=True)
class CameraSettings:
    supabase_url: str
    publishable_key: str
    service_key: str
    source_key: str
    go2rtc_url: str
    rtsp_url: str
    go2rtc_username: str
    go2rtc_password: str
    allowed_networks: str
    checkpoint: str
    model_config: str | None
    inference_workers: int

    @classmethod
    def load(cls):
        train = Path(__file__).resolve().parents[3] / "vision" / "train"
        return cls(
            os.getenv("SUPABASE_URL", "").rstrip("/"),
            os.getenv("SUPABASE_PUBLISHABLE_KEY") or os.getenv("SUPABASE_ANON_KEY", ""),
            os.getenv("SUPABASE_SERVICE_ROLE_KEY", ""),
            os.getenv("CAMERA_SOURCE_KEY", ""),
            os.getenv("GO2RTC_API_URL", "http://127.0.0.1:1984").rstrip("/"),
            os.getenv("GO2RTC_RTSP_URL", "rtsp://127.0.0.1:8554").rstrip("/"),
            os.getenv("GO2RTC_USERNAME", ""), os.getenv("GO2RTC_PASSWORD", ""),
            os.getenv("CAMERA_ALLOWED_NETWORKS", "192.168.0.0/16,10.0.0.0/8,172.16.0.0/12"),
            os.getenv("CAMERA_CHECKPOINT", str(train / "artifacts/simple-v4/model/best.pt")),
            os.getenv("CAMERA_MODEL_CONFIG") or None,
            max(1, int(os.getenv("CAMERA_INFERENCE_WORKERS", "2"))),
        )

    @property
    def configured(self):
        return all((self.supabase_url, self.publishable_key, self.service_key, self.source_key))
