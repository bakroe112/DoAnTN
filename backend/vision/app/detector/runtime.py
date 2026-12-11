"""Frame sampling and the result of the fall rules for one tracked person."""
from dataclasses import dataclass

import numpy as np

ALERT_MESSAGE = "Phát hiện dấu hiệu ngã, vui lòng kiểm tra người đó"


class FrameSampler:
    """Chọn tối đa 5 mẫu/giây nhưng giữ thời điểm nhận ảnh thực tế.

    Ảnh đến trễ thì bỏ mốc đã lỡ, không nhân đôi ảnh để bù.
    Cho phép lệch 5 ms để dao động thời gian nhỏ không làm mất một mẫu.
    """

    def __init__(self, fps: float):
        if not np.isfinite(fps) or fps <= 0:
            raise ValueError("fps must be positive")
        self.period = 1 / float(fps)
        self.reset()

    def reset(self) -> None:
        self.next_sample: float | None = None
        self.last_arrival: float | None = None

    def accept(self, timestamp: float) -> bool:
        if not np.isfinite(timestamp):
            raise ValueError("timestamp must be finite")
        if self.last_arrival is not None and timestamp <= self.last_arrival:
            raise ValueError("timestamps must strictly increase")
        self.last_arrival = timestamp
        if self.next_sample is None:
            self.next_sample = timestamp + self.period
            return True
        if timestamp < self.next_sample - min(0.005, self.period * 0.1):
            return False
        periods = max(1, int(np.floor((timestamp - self.next_sample) / self.period)) + 1)
        self.next_sample += periods * self.period
        return True



@dataclass
class FallDetection:
    """Tracked person, posture measurements and alert state."""
    track_id: int
    bbox: tuple
    keypoints: np.ndarray
    is_fall: bool = False
    alert: bool = False
    suspected: bool = False
    message: str | None = None
    reason: str = "tracking"
    torso_angle_degrees: float | None = None
    hip_drop_ratio: float | None = None
    confirmation_seconds: float | None = None
