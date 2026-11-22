"""YOLO Pose lấy 17 khớp; ByteTrack giữ ID để không trộn hai người với nhau."""
from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
import math

import cv2
import numpy as np


@dataclass
class PoseObservation:
    track_id: int
    keypoints: np.ndarray
    bbox: np.ndarray


class PoseTracker:
    def __init__(self, config: dict):
        import torch
        from ultralytics import YOLO
        self.config = config
        p = config["pose"]
        if not Path(p["weights"]).is_file():
            raise FileNotFoundError(f"Thiếu {p['weights']}. Chạy lệnh extract download-weights trước.")
        self.model = YOLO(p["weights"], task="pose")
        if self.model.task != "pose":
            raise ValueError("Cần trọng số YOLO Pose, không phải YOLO detect.")
        self.device = (0 if torch.cuda.is_available() else "cpu") if p["device"] == "auto" else p["device"]

    def reset(self):
        if self.model.predictor is not None:
            for tracker in getattr(self.model.predictor, "trackers", []):
                tracker.reset()

    def track(self, frame: np.ndarray) -> list[PoseObservation]:
        return self.track_batch([frame])[0]

    def track_batch(self, frames: list[np.ndarray]) -> list[list[PoseObservation]]:
        """Xử lý một nhóm ảnh; bộ theo dõi vẫn nhận ảnh theo đúng thứ tự thời gian."""
        if not frames:
            return []
        p = self.config["pose"]
        results = self.model.track(frames, persist=True, tracker=p["tracker"],
                                  imgsz=p["imgsz"], conf=p["confidence"], iou=p["iou"],
                                  device=self.device, verbose=False, batch=len(frames))
        return [self._observations(result) for result in results]

    @staticmethod
    def _observations(result) -> list[PoseObservation]:
        if result.boxes is None or result.boxes.id is None or result.keypoints is None:
            return []
        keypoints = result.keypoints.data.cpu().numpy()
        if keypoints.shape[1:] != (17, 3):
            raise ValueError(f"Expected COCO 17 x (x,y,conf), got {keypoints.shape}")
        return [PoseObservation(int(track_id), kp.astype(np.float32), box.astype(np.float32))
                for track_id, kp, box in zip(result.boxes.id.cpu().numpy(), keypoints,
                                            result.boxes.xyxy.cpu().numpy())]


def iter_video_samples(path: str | Path, fps: float = 15):
    """Lấy 5 mẫu mỗi giây từ video, giữ đúng thời gian và không lặp lại ảnh."""
    cap = cv2.VideoCapture(str(path))
    try:
        if not cap.isOpened():
            raise ValueError(f"Không mở được video: {path}")
        source_fps = float(cap.get(cv2.CAP_PROP_FPS))
        if not math.isfinite(source_fps) or source_fps < fps - 0.01:
            raise ValueError(f"FPS nguồn {source_fps} thấp hơn {fps} hoặc không hợp lệ: {path}")
        index = 0
        sample = 0
        while cap.grab():
            frame_time = index / source_fps
            if frame_time + 1e-8 >= sample / fps:
                ok, frame = cap.retrieve()
                if not ok or frame is None:
                    raise ValueError(f"Lỗi giải mã frame {index}: {path}")
                yield sample / fps, frame
                sample += 1
            index += 1
    finally:
        cap.release()


def verify_pose_weights(predictor, config: dict) -> str:
    """Camera phải dùng cùng trọng số YOLO đã dùng để lấy dữ liệu train."""
    from .data import file_sha256

    expected = predictor.checkpoint.get("provenance", {}).get("pose_weights_sha256")
    if not expected:
        raise ValueError("Checkpoint is missing pose-weights provenance; retrain with preparation metadata.")
    actual = file_sha256(Path(config["pose"]["weights"]))
    if actual != expected:
        raise ValueError("Pose weights changed since training; restore the trained YOLOv8-Pose weights.")
    return actual
