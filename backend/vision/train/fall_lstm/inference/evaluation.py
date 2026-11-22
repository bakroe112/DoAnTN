"""Đánh giá model và cảnh báo trên tập test với ngưỡng đã chọn từ validation."""
import json
from pathlib import Path
from types import SimpleNamespace
import numpy as np

from ..core.config import feature_settings
from ..core.data import LIMITATIONS, file_sha256, load_manifest, verified_cache, write_json
from ..core.model import FallPredictor, load_checkpoint
from ..training.prepare import load_bags
from .runtime import TemporalFallMonitor, detection_event
from ..training.training import binary_metrics, probabilities


def replay_cache(cache_path: Path, predictor, config: dict) -> dict:
    """Chạy lại từng mẫu khớp đã lưu, kể cả mẫu không nhìn thấy người."""
    monitor = TemporalFallMonitor(config, predictor)
    alerts = []
    with np.load(cache_path, allow_pickle=False) as cache:
        times = cache["times"]
        sampled_times = cache["sampled_times"]
        ids, keypoints, boxes = cache["track_ids"], cache["keypoints"], cache["boxes"]
        if len(times) and (np.any(np.diff(times) < 0) or times.min() < 0):
            raise ValueError(f"Invalid observation timestamps in {cache_path}")
        cursor = 0
        for timestamp in sampled_times:
            observations = []
            while cursor < len(times) and times[cursor] <= timestamp + 1e-5:
                if abs(float(times[cursor]) - float(timestamp)) > 1e-4:
                    raise ValueError(f"Observation not on sampled grid in {cache_path}")
                observations.append(SimpleNamespace(track_id=int(ids[cursor]), keypoints=keypoints[cursor], bbox=boxes[cursor]))
                cursor += 1
            detections = monitor.update(float(timestamp), observations)
            for detection in detections:
                if detection.alert:
                    alerts.append(detection_event(detection, timestamp))
        if cursor != len(times):
            raise ValueError(f"Unconsumed observations in {cache_path}")
        duration = float(sampled_times[-1] + 1 / config["sequence"]["fps"]) if len(sampled_times) else 0
    return {"duration_seconds": duration, "has_valid_predictions": monitor.statistics["valid_inferences"] > 0,
            "has_usable_observations": monitor.statistics["valid_inferences"] > 0,
            "alerts": alerts,  "statistics": monitor.statistics}


def run_replay(predictor, config, manifest_path, split_path, split, output):
    manifest = load_manifest(manifest_path)
    ids = set(json.loads(Path(split_path).read_text(encoding="utf-8"))["splits"][split])
    rows = []
    for video in manifest["videos"]:
        if video["video_id"] not in ids:
            continue
        report = replay_cache(verified_cache(config, video), predictor, config)
        rows.append({"video_id": video["video_id"], "label": video["label"], **report})
    metrics = binary_metrics(np.array([r["label"] for r in rows]),
                             np.array([float(bool(r["alerts"])) for r in rows]), .5)
    metrics.pop("threshold")
    report = {"split": split, "metric_unit": "video_alert", "threshold": predictor.threshold, **metrics,
              "videos_with_predictions": sum(r["has_valid_predictions"] for r in rows),
              "videos_without_predictions": sum(not r["has_valid_predictions"] for r in rows),
              "videos": rows}
    write_json(output, report)
    return report


def evaluate(cfg):
    checkpoint_path = Path(cfg["paths"]["model_dir"]) / "best.pt"
    model, checkpoint, device = load_checkpoint(checkpoint_path, cfg["training"]["device"])
    if checkpoint.get("supervision") != "video_mil_max" or checkpoint.get("threshold_source") != "validation_only":
        raise ValueError("Expected a video-MIL checkpoint with frozen validation threshold")
    if feature_settings(cfg) != feature_settings(checkpoint["config"]):
        raise ValueError("Checkpoint feature configuration changed")
    testing = load_bags(cfg, "test")
    if any(checkpoint["provenance"].get(k) != v for k, v in testing["provenance"].items()):
        raise ValueError("Preparation changed after training; retrain before evaluating")
    root = Path(cfg["automatic_root"])
    for name in ("train", "val"):
        if file_sha256(root / f"{name}.npz") != checkpoint["provenance"][f"{name}_bags_sha256"]:
            raise ValueError("Train/validation bags changed after training")
    scores = probabilities(model, testing, device, 16)
    metrics = binary_metrics(testing["y"], scores, checkpoint["threshold"])
    report = {"status": "evaluated", "metric_unit": "video", "split": "test", **metrics,
              "checkpoint_sha256": file_sha256(checkpoint_path), "test_bags_sha256": testing["file_sha256"],
              "threshold_source": "validation_only", "limitations": LIMITATIONS}
    destination = Path(cfg["paths"]["report_dir"])
    write_json(destination / "test_metrics.json", report)
    write_json(destination / "test_predictions.json", [
        {"video_id": str(vid), "label": int(y), "probability": float(p)}
        for vid, y, p in zip(testing["video_ids"], testing["y"], scores)])
    predictor = FallPredictor(checkpoint_path, str(device))
    event_report = run_replay(predictor, checkpoint["config"], root / "manifest.json", root / "splits.json",
                              "test", destination / "test_alerts.json")
    report["alert_metrics"] = {k: v for k, v in event_report.items() if k != "videos"}
    write_json(destination / "test_metrics.json", report)
    summary_path = checkpoint_path.parent / "training_summary.json"
    summary = json.loads(summary_path.read_text(encoding="utf-8"))
    summary["test_evaluated"] = True
    write_json(summary_path, summary)
    return report
