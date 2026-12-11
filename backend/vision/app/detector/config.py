"""Runtime settings for pose tracking and fall rules."""
import json
from pathlib import Path

VISION_ROOT = Path(__file__).resolve().parents[2]


def load_config(path: str | Path | None = None) -> dict:
    config = {
        "pose": {
            "weights": "weights/yolov8s-pose.pt",
            "device": "auto",
            "imgsz": 640,
            "confidence": 0.25,
            "iou": 0.7,
            "tracker": "bytetrack.yaml",
        },
        "sequence": {"fps": 5},
        "quality": {"min_keypoint_conf": 0.25},
        "runtime": {"max_gap_seconds": 0.5, "track_timeout_seconds": 1.0},
        "alert": {"cooldown_seconds": 10.0},
    }
    if path is not None:
        overrides = json.loads(Path(path).read_text(encoding="utf-8-sig"))
        for section, values in config.items():
            values.update(overrides.get(section, {}))
    config["pose"]["weights"] = str((VISION_ROOT / config["pose"]["weights"]).resolve())
    return config
