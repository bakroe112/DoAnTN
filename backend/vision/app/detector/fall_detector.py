"""Camera adapter for YOLOv8-Pose tracking and the fall rules."""
import time
from pathlib import Path

import numpy as np

from .config import load_config
from .fall_rules import RuleFallMonitor
from .pose import PoseTracker
from .runtime import FallDetection, FrameSampler


class FallDetector:
    """Sample poses at 5 FPS and track each person independently."""

    def __init__(self, config_path: str | Path | None = None):
        self.config = load_config(config_path)
        self.monitor = RuleFallMonitor(self.config)
        self.pose_model = PoseTracker(self.config)
        self.sampler = FrameSampler(self.config["sequence"]["fps"])
        self.last_sample: float | None = None

    def reset(self) -> None:
        self.pose_model.reset()
        self.monitor.reset()
        self.sampler.reset()
        self.last_sample = None

    def detect(self, frame: np.ndarray, timestamp: float | None = None) -> list[FallDetection]:
        timestamp = time.monotonic() if timestamp is None else float(timestamp)
        if self.last_sample is not None:
            elapsed = timestamp - self.last_sample
            if elapsed <= 0:
                raise ValueError("timestamp must increase; call reset() after a camera change")
            if elapsed > self.config["runtime"]["track_timeout_seconds"]:
                self.reset()
        if not self.sampler.accept(timestamp):
            return []
        self.last_sample = timestamp
        return self.monitor.update(timestamp, self.pose_model.track(frame))
