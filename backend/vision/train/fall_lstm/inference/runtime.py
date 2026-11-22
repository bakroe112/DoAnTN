"""Một lịch sử khớp và một bộ đếm cảnh báo riêng cho mỗi ID người."""
from collections import deque
from dataclasses import dataclass
import numpy as np
from .alerts import AlertGate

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
    """Kết quả cho một người: vị trí khung, điểm model và trạng thái cảnh báo."""
    track_id: int
    confidence: float | None
    bbox: tuple
    keypoints: np.ndarray
    is_fall: bool = False
    alert: bool = False
    suspected: bool = False
    message: str | None = None
    reason: str = "tracking"
    motion_score: float | None = None
    still_seconds: float = 0.0
    suspect_threshold: float = 0.0
    event_confidence: float | None = None


def detection_event(detection, timestamp):
    """Đổi kết quả thành một dòng dữ liệu để ghi báo cáo video chạy thử."""
    return {"time": float(timestamp), "track_id": detection.track_id,
            "probability": detection.event_confidence, "message": detection.message,
            "kind": "fall", "reason": detection.reason}


@dataclass
class Track:
    poses: deque
    boxes: deque
    times: deque
    gate: AlertGate
    last_seen: float


def motion_speed(previous, current, box, elapsed, min_conf):
    """Tốc độ dịch chuyển khớp đã chia cho kích thước người và thời gian."""
    visible = ((previous[:, 2] >= min_conf) & (current[:, 2] >= min_conf)
               & np.isfinite(previous).all(axis=1) & np.isfinite(current).all(axis=1))
    if (visible.sum() < 4 or elapsed <= 0 or not np.isfinite(box).all()
            or box[2] <= box[0] or box[3] <= box[1]):
        return None
    scale = max(float(np.linalg.norm(box[2:] - box[:2])), 1)
    return float(np.median(np.linalg.norm(current[visible, :2] - previous[visible, :2], axis=1)) / scale / elapsed)


class TemporalFallMonitor:
    """Mỗi người có 5 mẫu gần nhất và một bộ đếm bất động/cảnh báo riêng."""
    def __init__(self, config, predictor):
        self.config, self.predictor = config, predictor
        self.length = config["sequence"]["length"]
        self.fps = config["sequence"]["fps"]
        self.statistics = dict.fromkeys(("samples", "inferences", "valid_inferences", "rejected_sequences", "gaps", "alerts"), 0)
        self.tracks = {}
        self.last_timestamp = None

    def reset(self):
        self.tracks.clear()
        self.last_timestamp = None

    def new_track(self, timestamp):
        # deque tự bỏ mẫu cũ nhất khi đã đủ 5 mẫu, không trộn lịch sử giữa người.
        return Track(deque(maxlen=self.length), deque(maxlen=self.length), deque(maxlen=self.length),
                     AlertGate(self.config["alert"], self.predictor.threshold), timestamp)

    def update(self, timestamp, observations):
        """Nhận khớp của mẫu mới, dự đoán từng người rồi cập nhật cảnh báo."""
        if not np.isfinite(timestamp) or (self.last_timestamp is not None and timestamp <= self.last_timestamp):
            raise ValueError("Dữ liệu khớp hoặc timestamp không hợp lệ.")
        gap = self.config["runtime"]["max_gap_seconds"]
        if self.last_timestamp is not None and timestamp - self.last_timestamp > gap:
            self.statistics["gaps"] += 1
            for track in self.tracks.values():
                track.gate.interrupt()
                track.poses.clear()
                track.boxes.clear()
                track.times.clear()
        self.last_timestamp = timestamp
        self.statistics["samples"] += 1
        timeout = self.config["runtime"]["track_timeout_seconds"]
        self.tracks = {i: t for i, t in self.tracks.items() if timestamp - t.last_seen <= timeout}
        seen, results = set(), []
        for observation in observations:
            identity = int(observation.track_id)
            if identity in seen:
                raise ValueError("Dữ liệu khớp hoặc timestamp không hợp lệ.")
            seen.add(identity)
            kp = np.asarray(observation.keypoints, dtype=np.float32)
            box = np.asarray(observation.bbox, dtype=np.float32)
            if kp.shape != (17, 3) or box.shape != (4,):
                raise ValueError("Dữ liệu khớp hoặc timestamp không hợp lệ.")
            if identity not in self.tracks:
                self.tracks[identity] = self.new_track(timestamp)
            track = self.tracks[identity]
            if timestamp - track.last_seen > gap:
                track.poses.clear()
                track.boxes.clear()
                track.times.clear()
                track.gate.interrupt()
            speed = None
            if track.poses:
                # So với trung vị khoảng 1 giây trước để rung điểm khớp không thành cử động.
                reference = np.median(np.stack(track.poses), axis=0)
                reference[:, 2] = np.minimum(reference[:, 2], track.poses[-1][:, 2])
                elapsed = timestamp - float(np.median(track.times))
                speed = motion_speed(reference, kp, box, elapsed,
                                     self.config["quality"]["min_keypoint_conf"])
            track.last_seen = timestamp
            track.poses.append(kp.copy())
            track.boxes.append(box.copy())
            track.times.append(timestamp)
            probability = None
            if len(track.poses) == self.length:
                expected = (self.length - 1) / self.fps
                if abs(track.times[-1] - track.times[0] - expected) <= gap:
                    probability = self.predictor.predict(np.stack(track.poses), np.stack(track.boxes))
                    self.statistics["inferences"] += 1
                if probability is not None and (not np.isfinite(probability) or not 0 <= probability <= 1):
                    probability = None
                self.statistics["valid_inferences" if probability is not None else "rejected_sequences"] += 1
            decision = track.gate.update(timestamp, probability, speed)
            self.statistics["alerts"] += int(decision.alert)
            event_confidence = max(probability or 0, track.gate.peak_probability) if decision.alert else None
            results.append(FallDetection(identity, probability, tuple(map(float, box)), kp,
                is_fall=decision.confirmed, alert=decision.alert, suspected=decision.suspected,
                message=ALERT_MESSAGE if decision.confirmed else None, reason=decision.reason,
                motion_score=speed, still_seconds=0 if track.gate.still_since is None else timestamp - track.gate.still_since,
                suspect_threshold=self.predictor.threshold * self.config["alert"]["suspect_threshold_ratio"],
                event_confidence=event_confidence))
        # Người mất dấu không được cộng thời gian bất động.
        for identity, track in self.tracks.items():
            if identity not in seen:
                # Mẫu thiếu có confidence=0, giống cách tạo chuỗi lúc train.
                track.poses.append(np.zeros((17, 3), dtype=np.float32))
                track.boxes.append(np.zeros(4, dtype=np.float32))
                track.times.append(timestamp)
                track.gate.interrupt()
        return results
