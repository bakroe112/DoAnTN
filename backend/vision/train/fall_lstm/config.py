"""One effective configuration for extraction, training and inference.

All relative paths are anchored at vision/train, including custom configs.
"""
from __future__ import annotations

import copy
import json
import math
from pathlib import Path

TRAIN_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_CONFIG = Path(__file__).with_name("default_config.json")


def _merge(base: dict, update: dict) -> dict:
    for key, value in update.items():
        if isinstance(value, dict) and isinstance(base.get(key), dict):
            _merge(base[key], value)
        else:
            base[key] = value
    return base


def load_config(path: str | Path | None = None) -> dict:
    cfg = json.loads(DEFAULT_CONFIG.read_text(encoding="utf-8"))
    if path is not None:
        _merge(cfg, json.loads(Path(path).read_text(encoding="utf-8-sig")))
    return validate_config(cfg)


def validate_config(config: dict) -> dict:
    cfg = copy.deepcopy(config)
    for key, value in cfg["paths"].items():
        p = Path(value)
        cfg["paths"][key] = str(p.resolve() if p.is_absolute() else (TRAIN_ROOT / p).resolve())
    p = Path(cfg["pose"]["weights"])
    cfg["pose"]["weights"] = str(p.resolve() if p.is_absolute() else (TRAIN_ROOT / p).resolve())
    if cfg["sequence"]["length"] != 30 or cfg["sequence"]["fps"] != 15:
        raise ValueError("Phiên bản này dùng đúng 30 khung hình ở 15 FPS.")
    if cfg["model"] != {"input_size": 51, "hidden_size": 64, "num_layers": 1, "num_classes": 2}:
        raise ValueError("Mô hình mặc định phải là LSTM 1 lớp, 64 nút, đầu vào 51, đầu ra 2.")
    if not 1 <= cfg["training"]["epochs"] <= 30 or cfg["training"]["patience"] < 1:
        raise ValueError("epochs phải từ 1 đến 30; patience phải dương.")
    q = cfg["quality"]
    if not 0 < q["min_keypoint_conf"] <= 1 or not 1 <= q["min_visible_joints"] <= 17:
        raise ValueError("Ngưỡng độ tin cậy/số khớp không hợp lệ.")
    if not 0 < q["min_valid_frame_ratio"] <= 1 or q["max_missing_run"] < 0:
        raise ValueError("Cấu hình khung hình thiếu không hợp lệ.")
    if cfg["sequence"]["stride"] < 1 or cfg["training"]["batch_size"] < 1:
        raise ValueError("stride và batch_size phải dương.")
    if cfg.get("extraction", {}).get("batch_size", 16) < 1:
        raise ValueError("extraction.batch_size phải dương.")
    r, a = cfg["runtime"], cfg["alert"]
    if r["inference_stride"] < 1 or r["max_gap_seconds"] <= 0 or r["track_timeout_seconds"] < r["max_gap_seconds"]:
        raise ValueError("Cấu hình nhịp suy luận/khoảng mất dấu không hợp lệ.")
    if a["confirm_predictions"] < 2 or a["confirm_seconds"] <= 0 or a["cooldown_seconds"] < 0:
        raise ValueError("Cảnh báo cần nhiều lần suy luận, thời gian xác nhận dương, cooldown không âm.")
    if any(a[k] <= 0 for k in ("min_descent_body", "low_bbox_ratio", "descent_history_seconds", "descent_evidence_seconds", "max_confirmation_gap_seconds")):
        raise ValueError("Ngưỡng hình học và thời gian cảnh báo phải dương.")
    for key in ("persistent_low_seconds", "unobserved_low_seconds", "recovery_body"):
        if key in a and (not math.isfinite(a[key]) or a[key] <= 0):
            raise ValueError(f"alert.{key} phải hữu hạn và dương.")
    for key in ("min_shoulder_descent_body", "depth_max_height_ratio", "depth_max_torso_ratio",
                "depth_min_hip_drop_body", "depth_max_foot_shift_body"):
        if key in a and (not math.isfinite(a[key]) or not 0 < a[key] < 1):
            raise ValueError(f"alert.{key} phải hữu hạn và nằm giữa 0 và 1.")
    if "depth_min_aspect_gain" in a and (not math.isfinite(a["depth_min_aspect_gain"])
                                        or a["depth_min_aspect_gain"] <= 1):
        raise ValueError("alert.depth_min_aspect_gain phải hữu hạn và lớn hơn 1.")
    if "min_geometry_observations" in a and (
            isinstance(a["min_geometry_observations"], bool)
            or not isinstance(a["min_geometry_observations"], int)
            or a["min_geometry_observations"] < 3):
        raise ValueError("alert.min_geometry_observations phải là số nguyên ít nhất 3.")
    if a.get("unobserved_low_seconds", 5.0) < a.get("persistent_low_seconds", 2.0):
        raise ValueError("Cảnh báo thiếu diễn biến ngã phải chờ ít nhất bằng cảnh báo có bằng chứng hạ người.")
    ratios = cfg["split"]
    if any(ratios[k] <= 0 for k in ("train", "validation", "test")) or abs(sum(ratios.values()) - 1) > 1e-8:
        raise ValueError("Tỉ lệ chia tập phải dương và có tổng bằng 1.")
    if Path(cfg["paths"]["dataset_root"]).name == "fall_dataset_old":
        raise ValueError("Không được dùng fall_dataset_old.")
    return cfg


def resolve_path(config: dict, key: str) -> Path:
    return Path(config["paths"][key])


def inference_config(trained: dict, requested: dict) -> dict:
    """Keep learned feature settings, but allow alert tuning without retraining."""
    config = copy.deepcopy(trained)
    config["paths"] = copy.deepcopy(requested["paths"])
    config["alert"] = {**trained.get("alert", {}), **requested.get("alert", {})}
    return config
