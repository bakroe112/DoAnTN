"""Inventory, manually reviewed group splits, and event-labelled pose windows.

Run from backend: python -m vision.train.fall_lstm.data --help
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import json
import random
import re
from collections import Counter, defaultdict
from pathlib import Path

import numpy as np

VIDEO_EXTENSIONS = {".mp4", ".avi", ".mov", ".mkv"}
SPLIT_NAMES = ("train", "val", "test")


def write_json(path: Path, value) -> None:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding="utf-8")
    temporary.replace(path)


def manifest_digest(manifest: dict) -> str:
    return hashlib.sha256(json.dumps(manifest, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def cache_path(cache_dir: Path, video_id: str) -> Path:
    return Path(cache_dir) / (hashlib.sha256(video_id.encode()).hexdigest()[:20] + ".npz")


def load_manifest(path: Path) -> dict:
    value = json.loads(Path(path).read_text(encoding="utf-8-sig"))
    if value.get("version") != 1 or not isinstance(value.get("videos"), list):
        raise ValueError("Unsupported manifest; expected version=1 and videos list")
    ids = [r["video_id"] for r in value["videos"]]
    if len(ids) != len(set(ids)):
        raise ValueError("Duplicate video_id in manifest")
    for row in value["videos"]:
        if row.get("label") not in (0, 1):
            raise ValueError(f"Invalid label: {row['video_id']}")
        relative = Path(row["path"])
        if relative.is_absolute() or ".." in relative.parts:
            raise ValueError(f"Video path must stay inside dataset_root: {relative}")
        if "fall_dataset_old" in relative.parts:
            raise ValueError("fall_dataset_old is not an allowed source")
    return value


def suggest_group(name: str) -> str:
    """Display hints only. Filename patterns do not prove subject/session identity."""
    stem = Path(name).stem
    if re.match(r"^\d{8}_\d{6}", stem):
        return "date_" + stem[:8]
    # S_F001_cam1 and S_F001_cam2 are a plausible multi-view event.
    if re.search(r"_cam\d+$", stem, re.I):
        return re.sub(r"_cam\d+$", "", stem, flags=re.I)
    prefix = re.match(r"^([A-Za-z]+)(?:_|\d)", stem)
    return ("source_" + prefix.group(1)) if prefix else "unknown"


def inventory(dataset_root: Path, previous: dict | None = None, probe: bool = False) -> dict:
    root = Path(dataset_root).resolve()
    if root.name == "fall_dataset_old":
        raise ValueError("Use fall_dataset, never fall_dataset_old")
    old_rows = {r["video_id"]: r for r in (previous or {}).get("videos", [])}
    rows = []
    for folder, label in (("No_Fall", 0), ("Fall", 1)):
        raw = root / folder / "Raw_Video"
        if not raw.is_dir():
            raise FileNotFoundError(raw)
        for path in sorted(raw.rglob("*")):
            if not path.is_file() or path.suffix.lower() not in VIDEO_EXTENSIONS:
                continue
            video_id = path.relative_to(root).as_posix()
            stat = path.stat()
            row = dict(old_rows.get(video_id, {}))
            changed = row and (row.get("size_bytes") != stat.st_size or row.get("mtime_ns") != stat.st_mtime_ns)
            row.update(video_id=video_id, path=video_id, label=label,
                       size_bytes=stat.st_size, mtime_ns=stat.st_mtime_ns)
            row.setdefault("group_id", "")
            row.setdefault("group_reviewed", False)
            row.setdefault("annotation_reviewed", False)
            row.setdefault("events", [])
            row.setdefault("track_id", None)
            row.setdefault("excluded_reason", "")
            row["group_suggestion"] = suggest_group(path.name)
            if changed:
                row.update(group_reviewed=False, annotation_reviewed=False, events=[], track_id=None)
                row["review_note"] = "Source changed; recheck group and temporal annotations."
            if probe:
                import cv2
                cap = cv2.VideoCapture(str(path))
                fps = float(cap.get(cv2.CAP_PROP_FPS))
                frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
                ok, _ = cap.read()
                row.update(fps=fps if np.isfinite(fps) else 0., frame_count=frames,
                           duration=frames / fps if np.isfinite(fps) and fps > 0 else 0., readable=bool(ok))
                if not ok:
                    row["excluded_reason"] = "unreadable_video"
                cap.release()
            rows.append(row)
    return {"version": 1, "dataset_root": str(root), "videos": rows}


def _as_bool(value) -> bool:
    return str(value).strip().lower() in ("1", "true", "yes", "y")


def import_metadata(manifest: dict, csv_path: Path) -> dict:
    """CSV: video_id,group_id,group_reviewed,annotation_reviewed,events,track_id.

    events is a JSON list [{"start":seconds,"end":seconds}]. An optional
    subject_id/session_id links groups conservatively during splitting.
    """
    rows = {r["video_id"]: r for r in manifest["videos"]}
    seen = set()
    with Path(csv_path).open(encoding="utf-8-sig", newline="") as stream:
        for supplied in csv.DictReader(stream):
            video_id = supplied["video_id"].replace("\\", "/")
            if video_id not in rows:
                raise ValueError(f"Unknown video_id in CSV: {video_id}")
            if video_id in seen:
                raise ValueError(f"Duplicate video_id in CSV: {video_id}")
            seen.add(video_id)
            row = rows[video_id]
            for key in ("group_id", "subject_id", "session_id", "excluded_reason", "review_note"):
                if supplied.get(key) is not None:
                    row[key] = supplied[key].strip()
            for key in ("group_reviewed", "annotation_reviewed"):
                if supplied.get(key):
                    row[key] = _as_bool(supplied[key])
            if supplied.get("events"):
                row["events"] = json.loads(supplied["events"])
            elif supplied.get("event_start") and supplied.get("event_end"):
                row["events"] = [{"start": float(supplied["event_start"]), "end": float(supplied["event_end"])}]
            if supplied.get("track_id"):
                row["track_id"] = int(supplied["track_id"])
    return manifest


def active_rows(manifest: dict) -> list[dict]:
    return [r for r in manifest["videos"] if not r.get("excluded_reason")]


def data_status(manifest: dict, cache_dir: Path | None = None, inspect_cache: bool = False) -> dict:
    rows = active_rows(manifest)
    status = {"total_videos": len(manifest["videos"]), "eligible_videos": len(rows),
              "excluded_videos": len(manifest["videos"]) - len(rows),
              "by_label": {"No_Fall": sum(r["label"] == 0 for r in rows),
                           "Fall": sum(r["label"] == 1 for r in rows)},
              "groups_reviewed": sum(bool(r.get("group_reviewed")) for r in rows),
              "annotations_reviewed": sum(bool(r.get("annotation_reviewed")) for r in rows),
              "fall_videos_with_events": sum(r["label"] == 1 and bool(r.get("events")) for r in rows),
              "split_ready": False,
              "clinical_validation": "not_evaluated",
              "long_term_immobility_and_real_world_stability": "not_evaluated",
              "note": "Filename suggestions are unverified; CSV keypoints are not temporal fall labels."}
    if cache_dir is not None:
        cached = [r for r in rows if cache_path(cache_dir, r["video_id"]).is_file()]
        status["pose_caches_present"] = len(cached)
        status["pose_caches_missing"] = len(rows) - len(cached)
        if inspect_cache:
            counts = Counter()
            for row in cached:
                try:
                    with np.load(cache_path(cache_dir, row["video_id"]), allow_pickle=False) as cache:
                        counts["cached_videos_inspected"] += 1
                        counts["sampled_frames"] += len(cache["sampled_times"])
                        counts["shorter_than_30_samples"] += len(cache["sampled_times"]) < 30
                        counts["multiple_track_ids"] += len(np.unique(cache["track_ids"])) > 1
                        counts["no_tracked_person"] += len(cache["track_ids"]) == 0
                except (ValueError, OSError, KeyError):
                    counts["unreadable_cache"] += 1
            status["cache_inspection"] = dict(counts)
            status["cache_inspection_note"] = "Presence/shape inspection only; windows separately verify complete fingerprints."
    try:
        for row in rows:
            validate_annotations(row)
        components = group_components(rows)
        for label in (0, 1):
            if len({components[r["video_id"]] for r in rows if r["label"] == label}) < 3:
                raise ValueError(f"Need at least 3 independent groups for label {label}")
        status["split_ready"] = bool(rows)
    except ValueError as error:
        status["first_blocker"] = str(error)
    return status


def export_metadata(manifest: dict, target: Path) -> None:
    fields = ["video_id", "group_id", "subject_id", "session_id", "group_reviewed", "annotation_reviewed",
              "events", "track_id", "excluded_reason", "review_note", "group_suggestion"]
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open("w", newline="", encoding="utf-8-sig") as stream:
        writer = csv.DictWriter(stream, fieldnames=fields)
        writer.writeheader()
        for row in manifest["videos"]:
            values = {key: row.get(key, "") for key in fields}
            values["events"] = json.dumps(row.get("events", []), ensure_ascii=False)
            writer.writerow(values)


def validate_annotations(row: dict) -> None:
    if not row.get("group_reviewed") or not str(row.get("group_id", "")).strip():
        raise ValueError(f"Group has not been reviewed: {row['video_id']}")
    if not row.get("annotation_reviewed"):
        raise ValueError(f"Annotation has not been reviewed: {row['video_id']}")
    events = row.get("events", [])
    if not isinstance(events, list):
        raise ValueError(f"events must be a list: {row['video_id']}")
    if row["label"] == 1 and not events:
        raise ValueError(f"Fall video needs manual event start/end: {row['video_id']}")
    if row["label"] == 0 and events:
        raise ValueError(f"No_Fall video cannot have fall events: {row['video_id']}")
    previous_end = -1.
    for event in sorted(events, key=lambda e: e["start"]):
        start, end = float(event["start"]), float(event["end"])
        if not np.isfinite([start, end]).all() or start < 0 or end <= start or start < previous_end:
            raise ValueError(f"Invalid/overlapping event boundaries: {row['video_id']}")
        if row.get("duration") and end > row["duration"] + .1:
            raise ValueError(f"Event exceeds video duration: {row['video_id']}")
        previous_end = end


def group_components(rows: list[dict]) -> dict[str, str]:
    """Union group, known subject and known session, including multi-view clips."""
    parent = {r["video_id"]: r["video_id"] for r in rows}
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    def union(a, b):
        a, b = find(a), find(b)
        if a != b:
            parent[max(a, b)] = min(a, b)
    index = {}
    for row in rows:
        for key in ("group_id", "subject_id", "session_id", "sha256"):
            value = str(row.get(key, "")).strip()
            if value:
                token = (key, value)
                if token in index:
                    union(row["video_id"], index[token])
                else:
                    index[token] = row["video_id"]
    return {vid: find(vid) for vid in parent}


def split_manifest(manifest: dict, seed: int = 42, ratios=(.70, .15, .15)) -> dict:
    rows = active_rows(manifest)
    if not rows:
        raise ValueError("No eligible videos")
    for row in rows:
        validate_annotations(row)
    if len(ratios) != 3 or not np.isclose(sum(ratios), 1) or min(ratios) <= 0:
        raise ValueError("Split ratios must be three positive numbers summing to one")
    components = group_components(rows)
    groups = defaultdict(list)
    for row in rows:
        groups[components[row["video_id"]]].append(row)
    for label in (0, 1):
        count = sum(any(r["label"] == label for r in members) for members in groups.values())
        if count < 3:
            raise ValueError(f"Need at least 3 independent reviewed groups for label {label}; got {count}")
    totals = np.array([sum(r["label"] == label for r in rows) for label in (0, 1)], dtype=float)
    target = np.asarray(ratios)[:, None] * totals[None, :]
    rng = random.Random(seed)
    best = None
    # Largest groups first; random ties and several trials improve small datasets.
    for _ in range(64):
        names = list(groups)
        rng.shuffle(names)
        names.sort(key=lambda g: len(groups[g]), reverse=True)
        counts = np.zeros((3, 2), dtype=float)
        assignment = {name: [] for name in SPLIT_NAMES}
        for group in names:
            vector = np.array([sum(r["label"] == label for r in groups[group]) for label in (0, 1)])
            choices = []
            for i in range(3):
                trial = counts.copy()
                trial[i] += vector
                score = float(np.square((trial - target) / np.maximum(target, 1.)).sum())
                score += float(np.sum(trial == 0)) * 1000
                choices.append((score, rng.random(), i))
            i = min(choices)[2]
            counts[i] += vector
            assignment[SPLIT_NAMES[i]].extend(r["video_id"] for r in groups[group])
        score = float(np.square((counts - target) / np.maximum(target, 1.)).sum())
        score += float(np.sum(counts == 0)) * 1000
        if best is None or score < best[0]:
            best = (score, assignment, counts)
    if np.any(best[2] == 0):
        raise ValueError("Independent groups cannot form three splits with both labels; review more groups")
    doc = {"version": 1, "seed": seed, "ratios": list(ratios),
           "manifest_sha256": manifest_digest(manifest),
           "splits": {key: sorted(value) for key, value in best[1].items()},
           "counts": {name: {"No_Fall": int(best[2][i, 0]), "Fall": int(best[2][i, 1])}
                      for i, name in enumerate(SPLIT_NAMES)}}
    validate_split(manifest, doc)
    return doc


def validate_split(manifest: dict, doc: dict) -> None:
    if doc.get("manifest_sha256") != manifest_digest(manifest):
        raise ValueError("Manifest changed since split; recreate splits and windows")
    rows = active_rows(manifest)
    by_id = {r["video_id"]: r for r in rows}
    for row in rows:
        validate_annotations(row)
    components = group_components(rows)
    seen, owner = set(), {}
    for name in SPLIT_NAMES:
        ids = doc.get("splits", {}).get(name, [])
        if not ids:
            raise ValueError(f"Empty split: {name}")
        if set(by_id[vid]["label"] for vid in ids if vid in by_id) != {0, 1}:
            raise ValueError(f"Split needs both labels: {name}")
        for vid in ids:
            if vid not in by_id or vid in seen:
                raise ValueError(f"Duplicate/unknown video across splits: {vid}")
            seen.add(vid)
            group = components[vid]
            if group in owner and owner[group] != name:
                raise ValueError(f"Subject/session/group leaked across splits: {vid}")
            owner[group] = name
    if seen != set(by_id):
        raise ValueError("Split must contain all eligible videos exactly once")


def select_event_windows(times: np.ndarray, length: int, stride: int, events: list[dict], fps: float) -> list[int]:
    """Only windows including onset AND the manually marked impact/end.

    Keep at least one frame before onset. Events longer than the receptive
    field are logged as unavailable rather than relabelled wholesale.
    """
    starts = set()
    for event in events:
        onset, impact = float(event["start"]), float(event["end"])
        candidates = [i for i in range(max(0, len(times) - length + 1))
                      if times[i] <= onset - .5 / fps and times[i + length - 1] >= impact]
        # Align to the event rather than silently losing an event between stride positions.
        starts.update(candidates[::stride])
    return sorted(starts)


def build_windows(manifest: dict, split_doc: dict, cfg: dict) -> dict:
    from .config import resolve_path
    from .preprocessing import PREPROCESSING_VERSION, normalize_sequence
    validate_split(manifest, split_doc)
    cache_dir = resolve_path(cfg, "cache_dir")
    output_dir = resolve_path(cfg, "windows_dir")
    output_dir.mkdir(parents=True, exist_ok=True)
    by_id = {r["video_id"]: r for r in active_rows(manifest)}
    sequence = cfg.get("sequence", {})
    length = int(sequence.get("length", 30))
    fps = float(sequence.get("fps", 15))
    stride = int(sequence.get("stride", 5))
    if length != 30 or fps != 15 or stride < 1:
        raise ValueError("Version 1 requires length=30, fps=15, stride>=1")
    quality = cfg.get("quality", {})
    weights = Path(cfg["pose"]["weights"])
    if not weights.is_file():
        raise FileNotFoundError(f"Missing pose weights for cache provenance: {weights}")
    weights_hash = hashlib.sha256(weights.read_bytes()).hexdigest()
    root = resolve_path(cfg, "dataset_root").resolve()
    if Path(manifest["dataset_root"]).resolve() != root:
        raise ValueError("Manifest dataset_root differs from configured dataset_root")
    import cv2
    import ultralytics
    extraction_settings = {"pose": cfg["pose"], "fps": fps, "weights_sha256": weights_hash,
                           "ultralytics": ultralytics.__version__, "opencv": cv2.__version__, "cache_version": 1}
    result = {}
    for split in SPLIT_NAMES:
        xs, ys, vids, tids, starts = [], [], [], [], []
        rejected = Counter()
        cache_hashes = {}
        for video_id in split_doc["splits"][split]:
            row = by_id[video_id]
            path = cache_path(cache_dir, video_id)
            if not path.exists():
                rejected["missing_cache"] += 1
                continue
            cache_hashes[video_id] = hashlib.sha256(path.read_bytes()).hexdigest()
            with np.load(path, allow_pickle=False) as cache:
                source = (root / row["path"]).resolve()
                if not source.is_relative_to(root):
                    raise ValueError(f"Source outside dataset root: {video_id}")
                stat = source.stat()
                expected = {**extraction_settings, "video_id": video_id,
                            "size": stat.st_size, "mtime_ns": stat.st_mtime_ns}
                if "metadata" not in cache or json.loads(str(cache["metadata"])) != expected:
                    raise ValueError(f"Stale/incompatible pose cache; rerun extract: {video_id}")
                if row.get("size_bytes") != stat.st_size or row.get("mtime_ns") != stat.st_mtime_ns:
                    raise ValueError(f"Source changed after review; rerun inventory and review: {video_id}")
                times = np.asarray(cache["sampled_times"], dtype=float)
                observation_times = np.asarray(cache["times"], dtype=float)
                track_ids = np.asarray(cache["track_ids"], dtype=int)
                keypoints = np.asarray(cache["keypoints"], dtype=np.float32)
                if (observation_times.shape != track_ids.shape or keypoints.shape != (len(track_ids), 17, 3)
                        or not np.isfinite(observation_times).all() or np.any(track_ids < 0)):
                    raise ValueError(f"Invalid pose cache arrays: {video_id}")
                unique_ids = np.unique(track_ids)
                if row.get("track_id") is not None:
                    chosen = int(row["track_id"])
                    if chosen not in unique_ids:
                        rejected["annotated_track_not_found"] += 1
                        continue
                elif len(unique_ids) == 1:
                    chosen = int(unique_ids[0])
                else:
                    # Never assign a video-level Fall label to every detected person.
                    rejected["ambiguous_person_requires_track_id"] += 1
                    continue
                if len(times) < length or not np.isfinite(times).all():
                    rejected["too_short_or_invalid_timestamps"] += 1
                    continue
                if not np.allclose(np.diff(times), 1. / fps, atol=.001):
                    rejected["nonuniform_sample_times"] += 1
                    continue
                raw = np.zeros((len(times), 17, 3), dtype=np.float32)
                selected = track_ids == chosen
                positions = np.rint((observation_times[selected] - times[0]) * fps).astype(int)
                for position, pose in zip(positions, keypoints[selected]):
                    if 0 <= position < len(times):
                        raw[position] = pose
                indices = (list(range(0, len(times) - length + 1, stride)) if row["label"] == 0
                           else select_event_windows(times, length, stride, row["events"], fps))
                if not indices:
                    rejected["no_complete_event_window" if row["label"] else "too_short"] += 1
                accepted = 0
                for start in indices:
                    normalized = normalize_sequence(raw[start:start + length], quality)
                    if normalized is None:
                        rejected["window_missing_keypoints"] += 1
                        continue
                    if normalized.shape != (30, 51) or not np.isfinite(normalized).all():
                        raise ValueError(f"Invalid normalized shape/values for {video_id}")
                    xs.append(normalized)
                    ys.append(row["label"])
                    vids.append(video_id)
                    tids.append(chosen)
                    starts.append(float(times[start]))
                    accepted += 1
                if not accepted:
                    rejected["video_without_usable_window"] += 1
        metadata = {"version": 1, "split": split, "manifest_sha256": manifest_digest(manifest),
                    "splits_sha256": hashlib.sha256(resolve_path(cfg, "splits").read_bytes()).hexdigest(),
                    "normalization": PREPROCESSING_VERSION,
                    "sequence": sequence, "quality": quality, "config": cfg,
                    "pose_weights_sha256": weights_hash, "cache_sha256": cache_hashes,
                    "eligible_video_ids": split_doc["splits"][split], "rejected": dict(rejected)}
        np.savez_compressed(output_dir / f"{split}.npz",
                            X=np.asarray(xs, dtype=np.float32).reshape(-1, 30, 51),
                            y=np.asarray(ys, dtype=np.int64), video_ids=np.asarray(vids, dtype=str),
                            track_ids=np.asarray(tids, dtype=np.int64), start_times=np.asarray(starts, dtype=np.float64),
                            metadata_json=np.asarray(json.dumps(metadata, ensure_ascii=False)))
        result[split] = {"windows": len(ys), "labels": dict(Counter(ys)),
                         "videos_with_windows": len(set(vids)), "rejected": dict(rejected)}
    write_json(output_dir / "window_report.json", result)
    return result


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config")
    sub = parser.add_subparsers(dest="command", required=True)
    inventory_parser = sub.add_parser("inventory", help="Index only Fall/Raw_Video and No_Fall/Raw_Video")
    inventory_parser.add_argument("--probe", action="store_true", help="Read video headers and first frames")
    inventory_parser.add_argument("--metadata-csv", type=Path)
    sub.add_parser("split", help="Split reviewed subject/session groups before window creation")
    sub.add_parser("windows", help="Create train/val/test windows from cached YOLO poses")
    status_parser = sub.add_parser("status", help="Report missing group/event review and pose-cache coverage")
    status_parser.add_argument("--inspect-cache", action="store_true", help="Count short clips and ambiguous person IDs among available caches")
    export_parser = sub.add_parser("export-metadata", help="Write a review CSV for manual group/event metadata")
    export_parser.add_argument("--output", type=Path)
    args = parser.parse_args(argv)
    from .config import load_config, resolve_path
    cfg = load_config(args.config)
    manifest_path = resolve_path(cfg, "manifest")
    if args.command == "inventory":
        previous = load_manifest(manifest_path) if manifest_path.exists() else None
        doc = inventory(resolve_path(cfg, "dataset_root"), previous, args.probe)
        if args.metadata_csv:
            import_metadata(doc, args.metadata_csv)
        write_json(manifest_path, doc)
        print(json.dumps({"videos": len(doc["videos"]), "by_label": dict(Counter(r["label"] for r in doc["videos"])),
                          "excluded": sum(bool(r.get("excluded_reason")) for r in doc["videos"]),
                          "group_reviewed": sum(bool(r.get("group_reviewed")) for r in doc["videos"]),
                          "manifest": str(manifest_path)}, ensure_ascii=False, indent=2))
    elif args.command == "status":
        doc = data_status(load_manifest(manifest_path), resolve_path(cfg, "cache_dir"), args.inspect_cache)
        write_json(resolve_path(cfg, "report_dir") / "data_status.json", doc)
        print(json.dumps(doc, ensure_ascii=False, indent=2))
    elif args.command == "export-metadata":
        target = args.output or resolve_path(cfg, "report_dir") / "review_metadata.csv"
        export_metadata(load_manifest(manifest_path), target)
        print(target)
    elif args.command == "split":
        ratios = cfg.get("split", {"train": .7, "validation": .15, "test": .15})
        doc = split_manifest(load_manifest(manifest_path), int(cfg.get("training", {}).get("seed", 42)),
                             (ratios["train"], ratios["validation"], ratios["test"]))
        write_json(resolve_path(cfg, "splits"), doc)
        print(json.dumps(doc["counts"], indent=2))
    else:
        doc = build_windows(load_manifest(manifest_path),
                            json.loads(resolve_path(cfg, "splits").read_text(encoding="utf-8")), cfg)
        print(json.dumps(doc, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    try:
        main()
    except (ValueError, FileNotFoundError) as error:
        raise SystemExit(f"Cannot continue: {error}") from None
