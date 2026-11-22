"""Camera adapter for the YOLOv8-Pose + temporal LSTM fall pipeline."""
from __future__ import annotations

from pathlib import Path
import time

import numpy as np

from vision.train.fall_lstm.inference.runtime import FallDetection as FallResult, FrameSampler, TemporalFallMonitor


class FallDetector:
    """YOLO lấy khớp, LSTM đọc 5 mẫu ở 5 FPS, bộ đếm phát cảnh báo.

    Mỗi người có lịch sử riêng. Reset khi đổi hoặc nối lại camera.
    """

    def __init__(self, checkpoint_path: str | Path | None = None, config_path: str | Path | None = None):
        from vision.train.fall_lstm.core.config import inference_config, load_config
        from vision.train.fall_lstm.core.model import FallPredictor
        from vision.train.fall_lstm.core.pose import PoseTracker
        from vision.train.fall_lstm.core.pose import verify_pose_weights

        requested = load_config(config_path)
        checkpoint = Path(checkpoint_path) if checkpoint_path else Path(requested["paths"]["model_dir"]) / "best.pt"
        self.predictor = FallPredictor(checkpoint, device=requested.get("training", {}).get("device", "auto"))
        self.config = inference_config(self.predictor.config, requested)
        verify_pose_weights(self.predictor, self.config)
        self.pose_model = PoseTracker(self.config)
        self.monitor = TemporalFallMonitor(self.config, self.predictor)
        self.sampler = FrameSampler(self.config["sequence"]["fps"])
        self.last_sample: float | None = None

    def reset(self) -> None:
        self.pose_model.reset()
        self.monitor.reset()
        self.sampler.reset()
        self.last_sample = None

    def detect(self, frame: np.ndarray, timestamp: float | None = None) -> list[FallResult]:
        timestamp = time.monotonic() if timestamp is None else float(timestamp)
        if self.last_sample is not None:
            elapsed = timestamp - self.last_sample
            if elapsed <= 0:
                raise ValueError("timestamp must increase; call reset() after a camera change")
            if elapsed > self.config.get("runtime", {}).get("track_timeout_seconds", 1.0):
                self.reset()
        if not self.sampler.accept(timestamp):
            return []
        self.last_sample = timestamp
        return self.monitor.update(timestamp, self.pose_model.track(frame))


if __name__ == "__main__":
    from vision.train.fall_lstm.utils.demo import main

    main(["camera", "--source", "0"])
