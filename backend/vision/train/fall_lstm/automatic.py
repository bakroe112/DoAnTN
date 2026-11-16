"""Train LSTM from folder labels using video-level multiple-instance learning.

From backend: python -m vision.train.fall_lstm.automatic run
No event boundaries, person selection, or manually reviewed groups are required.
"""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
import json
from pathlib import Path
import random
import re

import numpy as np
import torch
from torch import nn

from .config import load_config
from .data import cache_path, group_components, inventory, manifest_digest, write_json
from .model import LABELS, PREPROCESSING_VERSION, build_model, choose_device, load_checkpoint
from .preprocessing import normalize_sequence
from .training import _feature_contract, _seed_everything, _sha256, binary_metrics, select_threshold

LIMITATIONS = [
    "Labels and metrics are per video, not per window, person, or confirmed alert.",
    "Filename episode/date groups and exact duplicates are kept together; sources and people may occur in multiple splits. This is not cross-subject validation.",
    "Short clips, missing poses, and untrackable motion are excluded and reported, not counted as correct predictions.",
    "A positive video may not contain a usable fall window; weak labels can be noisy.",
    "Video-level threshold selection does not calibrate camera alerts; real-world false alerts remain unmeasured.",
]


def automatic_config(path=None):
    cfg = load_config(path)
    root = Path(cfg.get("automatic_root", Path(cfg["paths"]["model_dir"]).parent / "automatic"))
    cfg["paths"].update(model_dir=str(root / "model"), report_dir=str(root / "reports"),
                        manifest=str(root / "manifest.json"), splits=str(root / "splits.json"),
                        windows_dir=str(root))
    cfg["supervision"] = "video_mil_max"
    cfg["automatic_root"] = str(root)
    return cfg


def source_group(video_id):
    """Filename episode hints, not verified identities. Keep variants/views together."""
    stem = Path(video_id).stem
    date = re.match(r"^(\d{8})_\d{6}", stem)
    if date:
        return "date_" + date[1]
    stem = re.sub(r"(?:_resized|_cam\d+)+$", "", stem, flags=re.I)
    numbered = re.fullmatch(r"([A-Za-z]+)_(?:[A-Za-z]+_?)?(\d+)", stem)
    if numbered:
        # Conservatively join matching numbered clips across Fall/No_Fall/action codes.
        return f"episode_{numbered[1].upper()}_{int(numbered[2])}"
    return "episode_" + stem.casefold()


def split_videos(manifest, seed, ratios):
    rows = manifest["videos"]
    components = group_components(rows)
    groups = defaultdict(list)
    for row in rows:
        groups[components[row["video_id"]]].append(row)
    totals = np.array([sum(r["label"] == label for r in rows) for label in (0, 1)])
    for label in (0, 1):
        if sum(any(r["label"] == label for r in g) for g in groups.values()) < 3:
            raise ValueError(f"Automatic source groups cannot form three splits with label {label}.")
    target = np.asarray(ratios)[:, None] * totals
    rng, best = random.Random(seed), None
    for _ in range(64):
        names = list(groups)
        rng.shuffle(names)
        names.sort(key=lambda g: len(groups[g]), reverse=True)
        counts = np.zeros((3, 2))
        assignments = [[], [], []]
        for name in names:
            vector = np.array([sum(r["label"] == label for r in groups[name]) for label in (0, 1)])
            choices = []
            for i in range(3):
                trial = counts.copy()
                trial[i] += vector
                score = np.square((trial - target) / np.maximum(target, 1)).sum() + (trial == 0).sum() * 1000
                choices.append((score, rng.random(), i))
            i = min(choices)[2]
            counts[i] += vector
            assignments[i].extend(r["video_id"] for r in groups[name])
        score = np.square((counts - target) / np.maximum(target, 1)).sum() + (counts == 0).sum() * 1000
        if best is None or score < best[0]:
            best = score, assignments, counts
    if (best[2] == 0).any():
        raise ValueError("Cannot form three automatic source-group splits with both labels.")
    return {"manifest_sha256": manifest_digest(manifest), "seed": seed,
            "group_method": "normalized_filename_episode_or_date_plus_exact_dedup_unverified_identity",
            "splits": {s: sorted(ids) for s, ids in zip(("train", "val", "test"), best[1])},
            "counts": {s: dict(zip(("No_Fall", "Fall"), map(int, c)))
                       for s, c in zip(("train", "val", "test"), best[2])}, "limitations": LIMITATIONS}


def pose_windows(cache, cfg):
    """All usable windows across IDs; never attach the video label to a window."""
    times = np.asarray(cache["sampled_times"], dtype=float)
    observed = np.asarray(cache["times"], dtype=float)
    ids = np.asarray(cache["track_ids"])
    poses = np.asarray(cache["keypoints"], dtype=np.float32)
    if (times.ndim != 1 or observed.ndim != 1 or ids.shape != observed.shape
            or poses.shape != (len(ids), 17, 3) or not np.isfinite(times).all()
            or not np.isfinite(observed).all() or not np.issubdtype(ids.dtype, np.integer)
            or (ids < 0).any()):
        raise ValueError("Invalid pose cache arrays")
    fps, length, stride = cfg["sequence"]["fps"], cfg["sequence"]["length"], cfg["sequence"]["stride"]
    if len(times) < length:
        return [], [], [], "shorter_than_30_samples"
    if not np.allclose(np.diff(times), 1 / fps, atol=.001):
        raise ValueError("Nonuniform pose sample times")
    xs, tracks, starts = [], [], []
    for track in np.unique(ids):
        selected = ids == track
        positions = np.rint((observed[selected] - times[0]) * fps).astype(int)
        if ((positions < 0).any() or (positions >= len(times)).any()
                or len(np.unique(positions)) != len(positions)
                or not np.allclose(times[positions], observed[selected], atol=.001)):
            raise ValueError("Invalid or duplicate tracked timestamps")
        raw = np.zeros((len(times), 17, 3), dtype=np.float32)
        raw[positions] = poses[selected]
        candidates = sorted(set(range(0, len(times) - length + 1, stride)) | {len(times) - length})
        for start in candidates:
            features = normalize_sequence(raw[start:start + length], cfg["quality"])
            if features is not None:
                xs.append(features)
                tracks.append(int(track))
                starts.append(float(times[start]))
    return xs, tracks, starts, None if xs else "no_usable_tracked_window"


def prepare(cfg):
    import cv2
    import ultralytics

    root = Path(cfg["automatic_root"])
    root.mkdir(parents=True, exist_ok=True)
    dataset = Path(cfg["paths"]["dataset_root"])
    # Re-inventory from folders; never change the existing manual manifest.
    manifest = inventory(dataset)
    total_videos = len(manifest["videos"])
    weights_hash = _sha256(Path(cfg["pose"]["weights"]))
    settings = {"pose": cfg["pose"], "fps": cfg["sequence"]["fps"], "weights_sha256": weights_hash,
                "ultralytics": ultralytics.__version__, "opencv": cv2.__version__, "cache_version": 1}
    bags, rejected, usable = {}, [], []
    for i, row in enumerate(manifest["videos"]):
        if i % 250 == 0:
            print(f"prepare {i}/{len(manifest['videos'])} videos; usable={len(usable)}", flush=True)
        source = dataset / row["path"]
        path = cache_path(Path(cfg["paths"]["cache_dir"]), row["video_id"])
        try:
            with np.load(path, allow_pickle=False) as cache:
                expected = {**settings, "video_id": row["video_id"], "size": row["size_bytes"],
                            "mtime_ns": row["mtime_ns"]}
                if json.loads(str(cache["metadata"].item())) != expected:
                    raise ValueError("stale_cache_rerun_extraction")
                xs, tracks, starts, reason = pose_windows(cache, cfg)
            if reason:
                rejected.append({"video_id": row["video_id"], "label": row["label"], "reason": reason})
                continue
            row.update(group_id=source_group(row["video_id"]), group_source="automatic_filename_episode_hint",
                       sha256=_sha256(source), cache_sha256=_sha256(path), window_count=len(xs))
            usable.append(row)
            bags[row["video_id"]] = (xs, tracks, starts)
        except (OSError, ValueError, KeyError) as exc:
            rejected.append({"video_id": row["video_id"], "label": row["label"], "reason": str(exc)})
    manifest["videos"] = usable
    manifest["supervision"] = "video_mil_max"
    # Identical bytes with opposite labels are contradictory; exclude the entire duplicate group.
    hashes = defaultdict(set)
    for row in usable:
        hashes[row["sha256"]].add(row["label"])
    conflicts = {h for h, labels in hashes.items() if len(labels) > 1}
    for row in usable:
        if row["sha256"] in conflicts:
            rejected.append({"video_id": row["video_id"], "label": row["label"], "reason": "conflicting_duplicate_labels"})
    unique = {}
    for row in usable:
        if row["sha256"] in conflicts:
            continue
        if row["sha256"] in unique:
            rejected.append({"video_id": row["video_id"], "label": row["label"],
                             "reason": "exact_duplicate", "duplicate_of": unique[row["sha256"]]["video_id"]})
        else:
            unique[row["sha256"]] = row
    manifest["videos"] = list(unique.values())
    # Preserve the preparation audit even if there are too few groups to split.
    write_json(root / "manifest.json", manifest)
    write_json(root / "reports" / "excluded.json", rejected)
    ratios = [cfg["split"][key] for key in ("train", "validation", "test")]
    split = split_videos(manifest, cfg["training"]["seed"], ratios)
    write_json(root / "splits.json", split)
    write_json(root / "config.json", cfg)
    for name, video_ids in split["splits"].items():
        xs, tracks, starts, offsets = [], [], [], [0]
        by_id = {r["video_id"]: r for r in manifest["videos"]}
        for vid in video_ids:
            features, tids, ts = bags[vid]
            xs.extend(features)
            tracks.extend(tids)
            starts.extend(ts)
            offsets.append(len(xs))
        metadata = {"supervision": "video_mil_max", "split": name, "config": cfg,
                    "manifest_sha256": manifest_digest(manifest), "splits_sha256": _sha256(root / "splits.json"),
                    "pose_weights_sha256": weights_hash}
        np.savez_compressed(root / f"{name}.npz", X=np.asarray(xs, dtype=np.float32),
                            offsets=np.asarray(offsets, dtype=np.int64), video_ids=np.asarray(video_ids),
                            y=np.array([by_id[v]["label"] for v in video_ids], dtype=np.int64),
                            track_ids=np.asarray(tracks, dtype=np.int64), start_times=np.asarray(starts),
                            metadata_json=np.asarray(json.dumps(metadata)))
    report = {"status": "prepared", "total_videos": total_videos,
              "usable_videos": len(manifest["videos"]), "excluded_videos": len(rejected),
              "exclusion_counts": dict(Counter(r["reason"] for r in rejected)), "excluded": rejected,
              "splits": split["counts"], "limitations": LIMITATIONS}
    write_json(root / "reports" / "preparation.json", report)
    return {key: value for key, value in report.items() if key != "excluded"}


def load_bags(cfg, name):
    root = Path(cfg["automatic_root"])
    manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))
    split = json.loads((root / "splits.json").read_text(encoding="utf-8"))
    digest = manifest_digest(manifest)
    if split["manifest_sha256"] != digest:
        raise ValueError("Automatic manifest changed; rerun prepare")
    by_id = {r["video_id"]: r for r in manifest["videos"]}
    components, owners = group_components(manifest["videos"]), {}
    seen = set()
    for part in ("train", "val", "test"):
        for vid in split["splits"][part]:
            if vid not in by_id or vid in seen:
                raise ValueError("Unknown or duplicate split video")
            seen.add(vid)
            group = components[vid]
            if group in owners and owners[group] != part:
                raise ValueError("Automatic episode/duplicate group leaked across splits")
            owners[group] = part
    if seen != set(by_id):
        raise ValueError("Incomplete automatic split")
    path = root / f"{name}.npz"
    with np.load(path, allow_pickle=False) as archive:
        data = {key: archive[key].copy() for key in ("X", "y", "offsets", "video_ids", "track_ids", "start_times")}
        metadata = json.loads(str(archive["metadata_json"].item()))
    provenance = {"manifest_sha256": digest, "splits_sha256": _sha256(root / "splits.json"),
                  "pose_weights_sha256": _sha256(Path(cfg["pose"]["weights"]))}
    if (any(metadata.get(k) != v for k, v in provenance.items())
            or metadata.get("supervision") != "video_mil_max" or metadata.get("split") != name
            or _feature_contract(metadata["config"]) != _feature_contract(cfg)):
        raise ValueError("Stale/incompatible video bags; rerun prepare")
    count, windows = len(data["y"]), len(data["X"])
    offsets = data["offsets"]
    if (data["X"].shape != (windows, 30, 51) or not np.isfinite(data["X"]).all()
            or data["y"].shape != (count,) or data["video_ids"].shape != (count,)
            or set(data["y"].tolist()) != {0, 1} or not np.issubdtype(data["y"].dtype, np.integer)
            or offsets.shape != (count + 1,) or not np.issubdtype(offsets.dtype, np.integer)
            or offsets[0] != 0 or offsets[-1] != windows or (np.diff(offsets) <= 0).any()
            or data["track_ids"].shape != (windows,) or (data["track_ids"] < 0).any()
            or data["start_times"].shape != (windows,) or not np.isfinite(data["start_times"]).all()
            or (data["start_times"] < 0).any()
            or data["video_ids"].tolist() != split["splits"][name]):
        raise ValueError("Invalid video bag arrays/assignments")
    for vid, label in zip(data["video_ids"], data["y"]):
        row = by_id[str(vid)]
        if int(label) != row["label"]:
            raise ValueError("Bag label differs from folder label")
        stat = (Path(cfg["paths"]["dataset_root"]) / row["path"]).stat()
        if stat.st_size != row["size_bytes"] or stat.st_mtime_ns != row["mtime_ns"]:
            raise ValueError(f"Source changed; rerun extraction/preparation: {vid}")
    data.update(provenance=provenance, file_sha256=_sha256(path))
    return data


def bag_logits(model, features, offsets):
    """Max positive log-odds over each bag: a Fall video needs one positive instance."""
    logits = model(features)
    margins = logits[:, 1] - logits[:, 0]
    maxima = torch.stack([margins[a:b].max() for a, b in zip(offsets[:-1], offsets[1:])])
    return torch.stack((torch.zeros_like(maxima), maxima), dim=1)


def batches(data, indices, batch_size):
    for start in range(0, len(indices), batch_size):
        chosen = indices[start:start + batch_size]
        slices = [data["X"][data["offsets"][i]:data["offsets"][i + 1]] for i in chosen]
        yield np.concatenate(slices), np.r_[0, np.cumsum([len(x) for x in slices])].tolist(), data["y"][chosen]


def probabilities(model, data, device, batch_size):
    model.eval()
    result = []
    with torch.inference_mode():
        for xs, offsets, _ in batches(data, np.arange(len(data["y"])), batch_size):
            scores = bag_logits(model, torch.from_numpy(xs).to(device), offsets)
            result.extend(torch.softmax(scores, dim=1)[:, 1].cpu().tolist())
    return np.asarray(result)


def train(cfg):
    settings = cfg["training"]
    _seed_everything(settings["seed"])
    torch.set_num_threads(int(settings.get("cpu_threads", 4)))
    device = choose_device(settings["device"])
    training, validation = load_bags(cfg, "train"), load_bags(cfg, "val")
    model = build_model(cfg).to(device)
    optimizer = torch.optim.Adam(model.parameters(), lr=settings["learning_rate"])
    criterion = nn.CrossEntropyLoss()
    rng = np.random.default_rng(settings["seed"])
    batch_size = min(settings["batch_size"], 16)  # Each video contains multiple windows.
    destination = Path(cfg["paths"]["model_dir"])
    destination.mkdir(parents=True, exist_ok=True)
    history, best_f1, stale = [], -1., 0
    for epoch in range(1, settings["epochs"] + 1):
        model.train()
        total_loss = 0.
        for xs, offsets, ys in batches(training, rng.permutation(len(training["y"])), batch_size):
            optimizer.zero_grad(set_to_none=True)
            logits = bag_logits(model, torch.from_numpy(xs).to(device), offsets)
            loss = criterion(logits, torch.from_numpy(ys).to(device))
            if not torch.isfinite(loss):
                raise RuntimeError("Nonfinite video-MIL training loss")
            loss.backward()
            nn.utils.clip_grad_norm_(model.parameters(), 5.)
            optimizer.step()
            total_loss += loss.item() * len(ys)
        scores = probabilities(model, validation, device, batch_size)
        threshold, metrics = select_threshold(validation["y"], scores)
        record = {"epoch": epoch, "train_loss": total_loss / len(training["y"]), **metrics}
        history.append(record)
        print(f"epoch={epoch:02d} loss={record['train_loss']:.4f} val_video_f1={metrics['f1_fall']:.4f} threshold={threshold:.2f}", flush=True)
        if metrics["f1_fall"] > best_f1 + 1e-12:
            best_f1, stale = metrics["f1_fall"], 0
            checkpoint = {"format_version": 1, "model_state": model.state_dict(), "config": cfg,
                          "labels": LABELS, "preprocessing_version": PREPROCESSING_VERSION,
                          "threshold": threshold, "threshold_source": "validation_only",
                          "supervision": "video_mil_max", "best_epoch": epoch, "validation_metrics": metrics,
                          "provenance": {**training["provenance"], "train_bags_sha256": training["file_sha256"],
                                         "val_bags_sha256": validation["file_sha256"]}, "limitations": LIMITATIONS}
            temporary = destination / "best.pt.tmp"
            torch.save(checkpoint, temporary)
            temporary.replace(destination / "best.pt")
        else:
            stale += 1
        write_json(destination / "history.json", history)
        if stale >= settings["patience"]:
            break
    _, checkpoint, _ = load_checkpoint(destination / "best.pt", "cpu")
    summary = {"status": "trained", "device": str(device), "train_videos": len(training["y"]),
               "validation_videos": len(validation["y"]), "epochs_completed": len(history),
               "best_epoch": checkpoint["best_epoch"], "validation_metrics": checkpoint["validation_metrics"],
               "test_evaluated": False, "limitations": LIMITATIONS}
    write_json(destination / "training_summary.json", summary)
    return summary


def evaluate(cfg):
    checkpoint_path = Path(cfg["paths"]["model_dir"]) / "best.pt"
    model, checkpoint, device = load_checkpoint(checkpoint_path, cfg["training"]["device"])
    if checkpoint.get("supervision") != "video_mil_max" or checkpoint.get("threshold_source") != "validation_only":
        raise ValueError("Expected a video-MIL checkpoint with frozen validation threshold")
    if _feature_contract(cfg) != _feature_contract(checkpoint["config"]):
        raise ValueError("Checkpoint feature configuration changed")
    testing = load_bags(cfg, "test")
    if any(checkpoint["provenance"].get(k) != v for k, v in testing["provenance"].items()):
        raise ValueError("Preparation changed after training; retrain before evaluating")
    root = Path(cfg["automatic_root"])
    for name in ("train", "val"):
        if _sha256(root / f"{name}.npz") != checkpoint["provenance"][f"{name}_bags_sha256"]:
            raise ValueError("Train/validation bags changed after training")
    scores = probabilities(model, testing, device, 16)
    metrics = binary_metrics(testing["y"], scores, checkpoint["threshold"])
    report = {"status": "evaluated", "metric_unit": "video", "split": "test", **metrics,
              "checkpoint_sha256": _sha256(checkpoint_path), "test_bags_sha256": testing["file_sha256"],
              "threshold_source": "validation_only", "limitations": LIMITATIONS}
    destination = Path(cfg["paths"]["report_dir"])
    write_json(destination / "test_metrics.json", report)
    write_json(destination / "test_predictions.json", [
        {"video_id": str(vid), "label": int(y), "probability": float(p)}
        for vid, y, p in zip(testing["video_ids"], testing["y"], scores)])
    return report


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("prepare", "train", "evaluate", "run"))
    parser.add_argument("--config", type=Path)
    args = parser.parse_args(argv)
    cfg = automatic_config(args.config)
    try:
        for command in (("prepare", "train", "evaluate") if args.command == "run" else (args.command,)):
            print(json.dumps(globals()[command](cfg), ensure_ascii=False, indent=2), flush=True)
    except (ValueError, OSError, KeyError, RuntimeError) as exc:
        parser.exit(2, f"Cannot continue: {exc}\n")


if __name__ == "__main__":
    main()
