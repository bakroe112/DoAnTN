"""Đọc cấu hình chung. Đường dẫn tương đối được tính từ thư mục vision/train."""
from __future__ import annotations

import copy
import json
import math
from pathlib import Path

TRAIN_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_CONFIG = Path(__file__).resolve().parents[1] / "default_config.json"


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
    if cfg["sequence"]["length"] != 5 or cfg["sequence"]["fps"] != 5:
        raise ValueError("Phiên bản này dùng đúng 5 khung hình ở 5 FPS.")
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
    if r["max_gap_seconds"] <= 0 or r["track_timeout_seconds"] < r["max_gap_seconds"]:
        raise ValueError("Thông số cảnh báo không hợp lệ; cần thời gian bất động đúng 5 giây.")
    if any(not math.isfinite(v) or v <= 0 for v in a.values()):
        raise ValueError("Thông số cảnh báo không hợp lệ; cần thời gian bất động đúng 5 giây.")
    if not 0 < a["suspect_threshold_ratio"] < 1 or a["still_seconds"] != 5:
        raise ValueError("Thông số cảnh báo không hợp lệ; cần thời gian bất động đúng 5 giây.")
    ratios = cfg["split"]
    if any(ratios[k] <= 0 for k in ("train", "validation", "test")) or abs(sum(ratios.values()) - 1) > 1e-8:
        raise ValueError("Tỉ lệ chia tập phải dương và có tổng bằng 1.")
    if Path(cfg["paths"]["dataset_root"]).name == "fall_dataset_old":
        raise ValueError("Không được dùng fall_dataset_old.")
    return cfg


def resolve_path(config: dict, key: str) -> Path:
    return Path(config["paths"][key])


def inference_config(trained: dict, requested: dict) -> dict:
    """Dùng đúng cấu hình đã train và hiệu chỉnh, chỉ đổi đường dẫn trên máy."""
    config = copy.deepcopy(trained)
    config["paths"] = copy.deepcopy(requested["paths"])
    # Ngưỡng đã chọn bằng validation thuộc checkpoint, không ghi đè bằng mặc định.
    config["alert"] = copy.deepcopy(trained["alert"])
    return config


def feature_settings(config: dict) -> dict:
    """Lấy các thông số phải giống nhau khi tạo dữ liệu và dùng model."""
    if not isinstance(config, dict) or not {"sequence", "quality"}.issubset(config):
        raise ValueError("Window metadata/checkpoint is missing its preprocessing configuration.")
    if not {"length", "fps"}.issubset(config["sequence"]):
        raise ValueError("Window metadata/checkpoint is missing length/fps.")
    return {
        "sequence": {key: config["sequence"][key] for key in ("length", "fps")},
        "quality": config["quality"],
        "pose": config.get("pose", {}),
    }
