"""Camera adapter for the YOLOv8-Pose + temporal LSTM fall pipeline."""
from __future__ import annotations

from pathlib import Path
import time

import numpy as np

from vision.train.fall_lstm.runtime import FallDetection as FallResult, FrameSampler, TemporalFallMonitor


class FallDetector:
    """Call detect(frame, timestamp_seconds) on one continuous camera stream.

    Each person has a tracking ID and a separate 30-frame history. ``is_fall``
    reports fall evidence; ``needs_check`` reports prolonged low posture without
    an observed fall. ``alert`` is true once per event of either kind.
    Reset on a camera change or reconnect. A trained checkpoint is required.
    """

    def __init__(self, checkpoint_path: str | Path | None = None, config_path: str | Path | None = None):
        from vision.train.fall_lstm.config import inference_config, load_config
        from vision.train.fall_lstm.model import FallPredictor
        from vision.train.fall_lstm.pose import PoseTracker
        from vision.train.fall_lstm.demo import verify_pose_weights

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
            if elapsed > self.config.get("runtime", {}).get("max_gap_seconds", 0.25):
                self.reset()
        if not self.sampler.accept(timestamp):
            return []
        self.last_sample = timestamp
        return self.monitor.update(timestamp, self.pose_model.track(frame))


if __name__ == "__main__":
    from vision.train.fall_lstm.demo import main

    main(["camera", "--source", "0"])
