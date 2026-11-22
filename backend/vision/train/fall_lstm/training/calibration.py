"""Chọn ngưỡng bằng chạy lại bộ đếm trên validation, không dùng test."""
import copy
import json
from pathlib import Path
from types import SimpleNamespace
import numpy as np
import torch
from ..inference.alerts import AlertGate
from ..core.data import manifest_digest, verified_cache, write_json
from ..core.model import FallPredictor
from ..inference.runtime import TemporalFallMonitor
from ..core.data import file_sha256
from .training import binary_metrics


def score_timeline(cache_file, predictor, config):
    # Chỉ dùng validation để lấy xác suất và chọn ngưỡng theo F2.
    cfg = copy.deepcopy(config)
    cfg["alert"]["suspect_threshold_ratio"] = .999
    proxy = SimpleNamespace(threshold=1.01, predict=predictor.predict)
    monitor = TemporalFallMonitor(cfg, proxy)
    frames = []
    with np.load(cache_file, allow_pickle=False) as cache:
        cursor = 0
        for timestamp in cache["sampled_times"]:
            people = []
            while cursor < len(cache["times"]) and cache["times"][cursor] <= timestamp + 1e-5:
                people.append(SimpleNamespace(track_id=cache["track_ids"][cursor],
                    keypoints=cache["keypoints"][cursor], bbox=cache["boxes"][cursor]))
                cursor += 1
            detections = monitor.update(float(timestamp), people)
            frames.append((float(timestamp), [(d.track_id, d.confidence, d.motion_score) for d in detections]))
    return frames


def alerts_for_timeline(frames, alert_config, threshold):
    gates, last_seen, emitted = {}, {}, 0
    for timestamp, people in frames:
        seen = set()
        for identity, probability, motion in people:
            if identity not in gates or timestamp - last_seen[identity] > 1:
                gates[identity] = AlertGate(alert_config, threshold)
            elif timestamp - last_seen[identity] > .5:
                gates[identity].interrupt()
            last_seen[identity] = timestamp
            seen.add(identity)
            emitted += int(gates[identity].update(timestamp, probability, motion).alert)
        for identity in gates.keys() - seen:
            gates[identity].interrupt()
    return emitted


def calibrate(config):
    root = Path(config["automatic_root"])
    checkpoint_path = root / "model/best.pt"
    predictor = FallPredictor(checkpoint_path, config["training"]["device"])
    manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
    split = json.loads((root / "splits.json").read_text(encoding="utf-8"))
    provenance = predictor.checkpoint["provenance"]
    if (manifest_digest(manifest) != provenance["manifest_sha256"]
            or file_sha256(root / "splits.json") != provenance["splits_sha256"]):
        raise ValueError("Dữ liệu hoặc cách chia tập đã đổi sau khi train.")
    validation_ids = set(split["splits"]["val"])
    validation = [r for r in manifest["videos"] if r["video_id"] in validation_ids]
    timelines = []
    for index, row in enumerate(validation):
        timelines.append(score_timeline(verified_cache(config, row), predictor, config))
        if index % 100 == 0:
            print(f"validation replay {index}/{len(validation)}", flush=True)
    labels = np.array([r["label"] for r in validation])
    best = None
    for threshold in np.arange(.1, .96, .05):
        for ratio in (.4, .6, .8):
            for motion in (.02, .04, .08):
                alert = {**config["alert"], "suspect_threshold_ratio": ratio, "motion_threshold": motion}
                predictions = np.array([float(alerts_for_timeline(t, alert, threshold) > 0) for t in timelines])
                metrics = binary_metrics(labels, predictions, .5)
                metrics.pop("threshold")  # Nhãn có/không cảnh báo, không phải ngưỡng xác suất model.
                # Chỉ dùng validation để lấy xác suất và chọn ngưỡng theo F2.
                negatives = metrics["negative_support"]
                false_rate = metrics["confusion_matrix"][0][1] / negatives
                within_budget = false_rate <= config["training"]["max_false_alert_rate"]
                rank = (within_budget, metrics["f2_fall"], metrics["recall_fall"],
                        metrics["precision_fall"], float(threshold))
                if best is None or rank > best[0]:
                    best = rank, float(round(threshold, 2)), alert, metrics
    _, threshold, alert, metrics = best
    checkpoint = torch.load(checkpoint_path, map_location="cpu", weights_only=True)
    checkpoint["threshold"] = threshold
    checkpoint["config"]["alert"] = alert
    checkpoint["alert_calibration"] = {"split": "val", "metric_unit": "video_alert", "metrics": metrics}
    temporary = checkpoint_path.with_suffix(".tmp")
    torch.save(checkpoint, temporary)
    temporary.replace(checkpoint_path)
    config["alert"] = alert
    write_json(root / "config.json", config)
    report = {"threshold": threshold, "alert": alert, "metrics": metrics,
              "false_alert_budget_met": bool(best[0][0]),
              "max_false_alert_rate": config["training"]["max_false_alert_rate"],
              "source": "validation_replay_only"}
    write_json(root / "reports/alert_calibration.json", report)
    return report
