"""Train on reviewed, grouped windows and evaluate once with a locked threshold."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import random
from pathlib import Path
from typing import Any

import numpy as np
import torch
from torch import nn
from torch.utils.data import DataLoader, TensorDataset

from .model import LABELS, PREPROCESSING_VERSION, build_model, choose_device, load_checkpoint


def binary_metrics(labels: np.ndarray, probabilities: np.ndarray, threshold: float) -> dict:
    """Fall is the positive class; confusion matrix rows=true, columns=predicted."""
    labels = np.asarray(labels).reshape(-1)
    probabilities = np.asarray(probabilities, dtype=np.float64).reshape(-1)
    if labels.size == 0 or labels.shape != probabilities.shape:
        raise ValueError("Metrics require equal, nonempty label/probability vectors.")
    if not np.isin(labels, [0, 1]).all() or not np.isfinite(probabilities).all():
        raise ValueError("Metrics require binary labels and finite probabilities.")
    labels = labels.astype(np.int64)
    if (probabilities < 0).any() or (probabilities > 1).any() or not 0 < threshold < 1:
        raise ValueError("Invalid probabilities or threshold.")
    prediction = (probabilities >= threshold).astype(np.int64)
    tn = int(np.sum((labels == 0) & (prediction == 0)))
    fp = int(np.sum((labels == 0) & (prediction == 1)))
    fn = int(np.sum((labels == 1) & (prediction == 0)))
    tp = int(np.sum((labels == 1) & (prediction == 1)))
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return {
        "threshold": float(threshold), "samples": int(labels.size),
        "precision_fall": precision, "recall_fall": recall, "f1_fall": f1,
        "confusion_matrix": [[tn, fp], [fn, tp]],
        "class_order": ["No_Fall", "Fall"],
        "positive_support": tp + fn, "negative_support": tn + fp,
    }


def select_threshold(labels: np.ndarray, probabilities: np.ndarray,
                     candidates: list[float] | None = None) -> tuple[float, dict]:
    """Use validation data only; deterministic ties favor precision, then 0.5."""
    candidates = candidates or [round(t / 100, 2) for t in range(10, 96, 5)]
    if len(set(np.asarray(labels).tolist())) != 2:
        raise ValueError("Threshold selection requires both classes in validation.")
    measured = [binary_metrics(labels, probabilities, float(t)) for t in candidates]
    best = max(measured, key=lambda m: (
        m["f1_fall"], m["precision_fall"], m["recall_fall"],
        -abs(m["threshold"] - 0.5), m["threshold"],
    ))
    return best["threshold"], best


def _sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def _write_json(path: Path, document: Any) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(document, ensure_ascii=False, indent=2, allow_nan=False) + "\n",
                    encoding="utf-8")


def _feature_contract(config: dict) -> dict:
    if not isinstance(config, dict) or not {"sequence", "quality"}.issubset(config):
        raise ValueError("Window metadata/checkpoint is missing its preprocessing configuration.")
    if not {"length", "fps"}.issubset(config["sequence"]):
        raise ValueError("Window metadata/checkpoint is missing length/fps.")
    return {
        "sequence": {key: config["sequence"][key] for key in ("length", "fps")},
        "quality": config["quality"],
        "pose": config.get("pose", {}),
    }


def _provenance(config: dict) -> dict:
    from .config import resolve_path
    from .data import load_manifest, manifest_digest, validate_split

    manifest_path = resolve_path(config, "manifest")
    split_path = resolve_path(config, "splits")
    manifest = load_manifest(manifest_path)
    split_doc = json.loads(split_path.read_text(encoding="utf-8"))
    validate_split(manifest, split_doc)
    return {
        "manifest_sha256": manifest_digest(manifest),
        "splits_sha256": _sha256(split_path),
        "pose_weights_sha256": _sha256(Path(config["pose"]["weights"])),
    }


def load_windows(config: dict, split: str, provenance: dict) -> dict:
    from .config import resolve_path

    path = resolve_path(config, "windows_dir") / f"{split}.npz"
    if not path.is_file():
        raise FileNotFoundError(f"Missing {path}. Run the windows preparation command first.")
    with np.load(path, allow_pickle=False) as archive:
        required = {"X", "y", "video_ids", "track_ids", "start_times", "metadata_json"}
        if not required.issubset(archive.files):
            raise ValueError(f"Window archive is missing provenance or arrays: {path}")
        data = {key: archive[key].copy() for key in required if key != "metadata_json"}
        metadata = json.loads(str(archive["metadata_json"].item()))
    expected = (int(config["sequence"]["length"]), 51)
    if data["X"].ndim != 3 or data["X"].shape[1:] != expected:
        raise ValueError(f"Expected normalized X[N,{expected[0]},51] in {path}.")
    count = len(data["X"])
    if count == 0:
        raise ValueError(f"No usable, annotated windows in {split}; review labels and extraction report.")
    if any(data[key].shape != (count,) for key in ("y", "video_ids", "track_ids", "start_times")):
        raise ValueError(f"Window/metadata lengths disagree in {path}.")
    if not np.issubdtype(data["X"].dtype, np.number) or not np.isfinite(data["X"]).all() or not np.isin(data["y"], [0, 1]).all():
        raise ValueError(f"Nonfinite features or nonbinary labels in {path}.")
    if len(np.unique(data["y"])) != 2:
        raise ValueError(f"The {split} windows need both No_Fall and Fall for meaningful evaluation.")
    if metadata.get("split") != split or metadata.get("normalization") != PREPROCESSING_VERSION:
        raise ValueError(f"Incompatible split or preprocessing in {path}.")
    for key, expected_hash in provenance.items():
        if metadata.get(key) != expected_hash:
            raise ValueError(f"Stale {split} windows: {key} changed. Rebuild windows before training.")
    if _feature_contract(metadata.get("config", {})) != _feature_contract(config):
        raise ValueError(f"Sampling, quality, or pose settings changed since {path} was prepared.")
    _validate_window_assignments(config, split, data, metadata)
    data["X"] = data["X"].astype(np.float32)
    data["y"] = data["y"].astype(np.int64)
    data["file_sha256"] = _sha256(path)
    return data


def _validate_window_assignments(config: dict, split: str, data: dict, metadata: dict) -> None:
    """Do not trust an archive merely because its metadata claims a split hash."""
    from .config import resolve_path
    from .data import load_manifest, validate_split

    manifest = load_manifest(resolve_path(config, "manifest"))
    split_doc = json.loads(resolve_path(config, "splits").read_text(encoding="utf-8"))
    validate_split(manifest, split_doc)
    assigned = set(split_doc["splits"][split])
    if set(metadata.get("eligible_video_ids", [])) != assigned:
        raise ValueError(f"{split} window provenance does not match its assigned videos.")
    if not set(data["video_ids"].tolist()).issubset(assigned):
        raise ValueError(f"A window video does not belong to the assigned {split} split.")
    by_id = {row["video_id"]: row for row in manifest["videos"]}
    if not np.issubdtype(data["start_times"].dtype, np.number) or not np.isfinite(data["start_times"]).all() or (data["start_times"] < 0).any():
        raise ValueError("Window start times must be finite and nonnegative.")
    track_ids = data["track_ids"]
    if not np.issubdtype(track_ids.dtype, np.number) or not np.isfinite(track_ids).all() or (track_ids < 0).any() or not np.equal(track_ids, np.floor(track_ids)).all():
        raise ValueError("Window track IDs must be nonnegative integers.")
    fps = float(config["sequence"]["fps"])
    span = (int(config["sequence"]["length"]) - 1) / fps
    for video_id, label, track_id, start in zip(
        data["video_ids"], data["y"], data["track_ids"], data["start_times"],
    ):
        row = by_id[str(video_id)]
        if int(label) != row["label"]:
            raise ValueError(f"Window label disagrees with the reviewed manifest: {video_id}")
        if row.get("track_id") is not None and int(track_id) != int(row["track_id"]):
            raise ValueError(f"Window person disagrees with the reviewed track: {video_id}")
        if row.get("duration") and start + span > float(row["duration"]) + 1 / fps:
            raise ValueError(f"Window exceeds the reviewed video duration: {video_id}")
        if label == 1 and not any(
            start <= float(event["start"]) - 0.5 / fps + 1e-8
            and start + span >= float(event["end"]) - 1e-8
            for event in row["events"]
        ):
            raise ValueError(f"Fall window does not contain the reviewed fall event: {video_id}")


def predict_batch(model: nn.Module, features: np.ndarray,
                  device: torch.device, batch_size: int = 64) -> np.ndarray:
    model.eval()
    probabilities: list[np.ndarray] = []
    with torch.inference_mode():
        for start in range(0, len(features), batch_size):
            tensor = torch.from_numpy(features[start:start + batch_size]).to(device)
            probabilities.append(torch.softmax(model(tensor), dim=1)[:, 1].cpu().numpy())
    return np.concatenate(probabilities)


def _seed_everything(seed: int) -> None:
    os.environ.setdefault("CUBLAS_WORKSPACE_CONFIG", ":4096:8")
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)
    torch.backends.cudnn.benchmark = False
    torch.backends.cudnn.deterministic = True
    torch.use_deterministic_algorithms(True, warn_only=True)


def train(config: dict) -> dict:
    from .config import resolve_path

    settings = config["training"]
    seed = int(settings["seed"])
    _seed_everything(seed)
    torch.set_num_threads(int(settings.get("cpu_threads", 4)))
    device = choose_device(settings.get("device", "auto"))
    provenance = _provenance(config)
    training = load_windows(config, "train", provenance)
    validation = load_windows(config, "val", provenance)
    if set(training["video_ids"]) & set(validation["video_ids"]):
        raise ValueError("A video occurs in both training and validation.")
    batch_size = int(settings["batch_size"])
    epochs = int(settings["epochs"])
    patience = int(settings["patience"])
    if not 1 <= epochs <= 30 or batch_size < 1 or patience < 1:
        raise ValueError("Use 1..30 epochs and positive batch_size/patience.")
    model = build_model(config).to(device)
    optimizer = torch.optim.Adam(model.parameters(), lr=float(settings["learning_rate"]))
    criterion = nn.CrossEntropyLoss()
    loader = DataLoader(
        TensorDataset(torch.from_numpy(training["X"]), torch.from_numpy(training["y"])),
        batch_size=batch_size, shuffle=True, num_workers=0,
        generator=torch.Generator().manual_seed(seed),
    )
    destination = resolve_path(config, "model_dir")
    destination.mkdir(parents=True, exist_ok=True)
    history: list[dict] = []
    best_f1 = -1.0
    stale = 0
    best_epoch = 0
    best_metrics = None
    candidates = settings.get("threshold_candidates")
    for epoch in range(1, epochs + 1):
        model.train()
        running_loss = 0.0
        for features, labels in loader:
            features, labels = features.to(device), labels.to(device)
            optimizer.zero_grad(set_to_none=True)
            loss = criterion(model(features), labels)
            loss.backward()
            nn.utils.clip_grad_norm_(model.parameters(), 5.0)
            optimizer.step()
            running_loss += float(loss.item()) * len(labels)
        probabilities = predict_batch(model, validation["X"], device, batch_size)
        threshold, metrics = select_threshold(validation["y"], probabilities, candidates)
        # This quantity uses probabilities from the same validation pass.
        true_probability = np.where(validation["y"] == 1, probabilities, 1 - probabilities)
        validation_loss = float(-np.log(np.clip(true_probability, 1e-7, 1)).mean())
        record = {"epoch": epoch, "train_loss": running_loss / len(training["y"]),
                  "validation_loss": validation_loss, **metrics}
        history.append(record)
        print(f"epoch={epoch:02d} loss={record['train_loss']:.4f} "
              f"val_f1={metrics['f1_fall']:.4f} threshold={threshold:.2f}", flush=True)
        if metrics["f1_fall"] > best_f1 + 1e-12:
            best_f1, best_epoch, best_metrics = metrics["f1_fall"], epoch, metrics
            stale = 0
            checkpoint = {
                "format_version": 1, "model_state": model.state_dict(), "config": config,
                "threshold": threshold, "threshold_source": "validation_only",
                "preprocessing_version": PREPROCESSING_VERSION, "labels": LABELS,
                "best_epoch": epoch, "validation_metrics": metrics,
                "provenance": {**provenance,
                               "train_windows_sha256": training["file_sha256"],
                               "val_windows_sha256": validation["file_sha256"]},
                "versions": {"torch": str(torch.__version__), "numpy": str(np.__version__)},
                "device": str(device),
            }
            temporary = destination / "best.pt.tmp"
            torch.save(checkpoint, temporary)
            temporary.replace(destination / "best.pt")
        else:
            stale += 1
        _write_json(destination / "history.json", history)
        if stale >= patience:
            break
    summary = {
        "status": "trained", "device": str(device), "seed": seed,
        "epochs_completed": len(history), "best_epoch": best_epoch,
        "early_stopped": len(history) < epochs,
        "parameters": sum(parameter.numel() for parameter in model.parameters()),
        "train_windows": len(training["y"]), "validation_windows": len(validation["y"]),
        "validation_metrics": best_metrics, "test_evaluated": False,
        "provenance": provenance,
    }
    _write_json(destination / "training_summary.json", summary)
    lines = [
        "# Kết quả huấn luyện LSTM", "",
        f"Thiết bị: `{device}`; seed: {seed}; {len(history)} epoch; model tốt nhất: epoch {best_epoch}.",
        f"Train: {len(training['y'])} cửa sổ; validation: {len(validation['y'])} cửa sổ.",
        f"F1 lớp ngã trên validation: {best_metrics['f1_fall']:.4f}.",
        f"Ngưỡng chọn bằng validation: {best_metrics['threshold']:.2f}.", "",
        "Tập test chưa được dùng trong lệnh train. Chạy lệnh evaluate với checkpoint này để đo test.",
        "Số liệu theo cửa sổ có chồng lấn; chúng không phải số cảnh báo trên video.",
        "Video dataset ngắn không chứng minh khả năng theo dõi bất động lâu hay độ ổn định ngoài thực tế.",
    ]
    (destination / "TRAINING.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    return summary


def evaluate(config: dict, checkpoint_path: str | Path | None = None) -> dict:
    from .config import resolve_path

    checkpoint_path = Path(checkpoint_path) if checkpoint_path else resolve_path(config, "model_dir") / "best.pt"
    model, checkpoint, device = load_checkpoint(checkpoint_path, config["training"].get("device", "auto"))
    if checkpoint.get("threshold_source") != "validation_only":
        raise ValueError("Checkpoint threshold must have been selected with validation only.")
    if _feature_contract(config) != _feature_contract(checkpoint["config"]):
        raise ValueError("Current pose/preprocessing configuration differs from the trained checkpoint.")
    provenance = _provenance(config)
    for key, value in provenance.items():
        if checkpoint["provenance"].get(key) != value:
            raise ValueError("Manifest or split changed after training; do not evaluate this checkpoint on a new split.")
    testing = load_windows(config, "test", provenance)
    probabilities = predict_batch(model, testing["X"], device, int(config["training"]["batch_size"]))
    metrics = binary_metrics(testing["y"], probabilities, float(checkpoint["threshold"]))
    report = {
        "status": "evaluated", "split": "test", "threshold_source": "validation_only",
        "checkpoint_sha256": _sha256(checkpoint_path),
        "test_windows_sha256": testing["file_sha256"], "provenance": provenance,
        **metrics,
        "limitations": [
            "Metrics are per overlapping window, not independent people or recording sessions.",
            "False warning events must be measured by replaying full held-out No_Fall videos through the temporal alert logic.",
            "Short dataset clips do not establish long-term immobility monitoring or real-world reliability.",
        ],
    }
    report_dir = resolve_path(config, "report_dir")
    _write_json(report_dir / "test_metrics.json", report)
    report_dir.mkdir(parents=True, exist_ok=True)
    np.savez_compressed(report_dir / "test_predictions.npz", y=testing["y"], probabilities=probabilities,
                        video_ids=testing["video_ids"], track_ids=testing["track_ids"],
                        start_times=testing["start_times"])
    tn, fp = metrics["confusion_matrix"][0]
    fn, tp = metrics["confusion_matrix"][1]
    text = [
        "# Đánh giá LSTM trên tập test", "",
        f"Số cửa sổ: {metrics['samples']}; ngưỡng cố định từ validation: {metrics['threshold']:.2f}.", "",
        "| Precision Fall | Recall Fall | F1 Fall |", "|---|---|---|",
        f"| {metrics['precision_fall']:.4f} | {metrics['recall_fall']:.4f} | {metrics['f1_fall']:.4f} |", "",
        "Ma trận nhầm lẫn (hàng: nhãn thật; cột: dự đoán):", "",
        "| | No_Fall | Fall |", "|---|---|---|",
        f"| No_Fall | {tn} | {fp} |", f"| Fall | {fn} | {tp} |", "",
        "Đây là kết quả theo cửa sổ. Chưa thay thế đánh giá cảnh báo nhầm trên toàn bộ video No_Fall.",
        "Video ngắn chưa đủ chứng minh theo dõi bất động lâu hoặc độ ổn định ngoài thực tế.",
    ]
    (report_dir / "EVALUATION.md").write_text("\n".join(text) + "\n", encoding="utf-8")
    return report


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=["train", "evaluate"])
    parser.add_argument("--config", type=Path)
    parser.add_argument("--checkpoint", type=Path, help="For evaluate only; defaults to model_dir/best.pt.")
    args = parser.parse_args()
    from .config import load_config

    try:
        config = load_config(args.config)
        result = train(config) if args.command == "train" else evaluate(config, args.checkpoint)
    except (ValueError, FileNotFoundError, KeyError, RuntimeError) as exc:
        parser.exit(2, f"{exc}\n")
    print(json.dumps(result, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
