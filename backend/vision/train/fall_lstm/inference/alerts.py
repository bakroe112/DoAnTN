"""Model quyết định nghi ngã; phần này chỉ đếm thời gian và chống báo lặp."""
from dataclasses import dataclass
import math


@dataclass
class GateResult:
    confirmed: bool = False
    alert: bool = False
    suspected: bool = False
    reason: str = "tracking"


class AlertGate:
    def __init__(self, config, threshold):
        self.config, self.threshold = config, threshold
        self.last_alert = -math.inf
        self.confirmed = False
        self.reason = "tracking"
        self.clear_evidence()

    def clear_evidence(self):
        self.suspect_count = 0
        self.suspected_at = None
        self.still_since = self.normal_since = self.moving_since = None
        self.peak_probability = 0.0

    def interrupt(self):
        # Không cộng thời gian mất hình vào bất động. Giữ chốt sự kiện đã báo.
        self.clear_evidence()

    def update(self, timestamp, probability, motion):
        cfg = self.config
        valid = probability is not None and math.isfinite(probability) and 0 <= probability <= 1
        high = valid and probability >= self.threshold
        suspect = valid and probability >= self.threshold * cfg["suspect_threshold_ratio"]
        moving = motion is not None and motion > cfg["motion_threshold"]
        # 1. Ghi nhận người đã trở lại bình thường và có chuyển động hay chưa.
        if valid and not suspect:
            if self.normal_since is None:
                self.normal_since = timestamp
        else:
            self.normal_since = None
        if moving:
            if self.moving_since is None:
                self.moving_since = timestamp
        else:
            self.moving_since = None
        if self.confirmed:
            if moving or motion is None:
                self.still_since = None
            recovered = (self.normal_since is not None and self.moving_since is not None
                         and timestamp - self.normal_since >= 2 and timestamp - self.moving_since >= 1)
            if not recovered:
                return GateResult(True, reason=self.reason)
            self.confirmed = False
            self.clear_evidence()
        # 2. LSTM đã xét cả chuỗi; điểm cao không cần chờ thêm 4 chuỗi lặp lại.
        if suspect:
            self.suspect_count += 1
        else:
            self.suspect_count = 0
        # 3. Giữ bằng chứng nghi ngã đủ lâu để kiểm tra bất động sau cú ngã.
        if self.suspected_at is not None and timestamp - self.suspected_at > cfg["suspect_seconds"]:
            self.suspected_at = self.still_since = None
            self.peak_probability = 0.0
        # Dự đoán nghi ngờ mới làm mới hạn 10 giây, không xóa bộ đếm đang bất động.
        if self.suspect_count >= 3:
            self.suspected_at = timestamp
        if valid and self.suspected_at is not None:
            self.peak_probability = max(self.peak_probability, probability)
        still = self.suspected_at is not None and motion is not None and not moving
        if still:
            if self.still_since is None:
                self.still_since = timestamp
        else:
            self.still_since = None
        still_confirmed = (self.still_since is not None
                           and timestamp - self.still_since + 1e-8 >= cfg["still_seconds"])
        if high or still_confirmed:
            self.confirmed = True
            self.reason = "model_confirmed" if high else "model_then_immobile"
            alert = timestamp - self.last_alert >= cfg["cooldown_seconds"]
            if alert:
                self.last_alert = timestamp
            return GateResult(True, alert, reason=self.reason)
        if self.suspected_at is not None:
            return GateResult(suspected=True, reason="checking_immobility")
        if valid:
            return GateResult(reason="tracking")
        return GateResult(reason="insufficient_sequence")
