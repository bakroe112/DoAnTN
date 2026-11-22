"""Chuẩn bị dữ liệu: đọc khớp đã lưu, bỏ bản trùng và chia train/val/test.

Một video chứa nhiều đoạn 5 mẫu. Nhãn thuộc về cả video, không gán Fall
cho mọi đoạn trong video vì người đó có thể còn đang đứng trước khi ngã.
"""
from collections import Counter, defaultdict
import json
from pathlib import Path
import numpy as np

from ..core.config import feature_settings
from ..core.data import (LIMITATIONS, cache_path, file_sha256, group_components, inventory,
                   manifest_digest, source_group, split_videos, write_json)
from .preprocessing import PREPROCESSING_VERSION, pose_windows


def extract(cfg):
    """Bước 1: lưu khớp 5 FPS; dùng cache để tiếp tục khi bị ngắt."""
    from .extract import extract_dataset
    manifest = inventory(Path(cfg["paths"]["dataset_root"]))
    write_json(Path(cfg["paths"]["manifest"]), manifest)
    return extract_dataset(cfg, "all")


def prepare(cfg):
    """Đọc cache -> bỏ dữ liệu không dùng được -> chia tập -> lưu chuỗi khớp."""
    import cv2
    import ultralytics

    root = Path(cfg["automatic_root"])
    root.mkdir(parents=True, exist_ok=True)
    dataset = Path(cfg["paths"]["dataset_root"])
    # 1. Đọc video từ hai thư mục Fall/No_Fall và đối chiếu cache khớp.
    manifest = inventory(dataset)
    total_videos = len(manifest["videos"])
    weights_hash = file_sha256(Path(cfg["pose"]["weights"]))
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
                       sha256=file_sha256(source), cache_sha256=file_sha256(path), window_count=len(xs))
            usable.append(row)
            bags[row["video_id"]] = (xs, tracks, starts)
        except (OSError, ValueError, KeyError) as exc:
            rejected.append({"video_id": row["video_id"], "label": row["label"], "reason": str(exc)})
    manifest["videos"] = usable
    manifest["supervision"] = "video_mil_max"
    # 2. Cùng một video nhưng có hai nhãn trái nhau thì loại cả nhóm đó.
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
    # Nối cả tên khác của video trùng trước khi bỏ bản sao, tránh lọt nhóm.
    components = group_components(usable)
    reference = Path(cfg["paths"].get("reference_dir", "")) / "splits.json"
    old_assignment = {}
    if reference.is_file():
        old = json.loads(reference.read_text(encoding="utf-8"))
        old_assignment = {vid: part for part, ids in old["splits"].items() for vid in ids}
    priority = {"train": 0, "val": 1, "test": 2}
    locked = {}
    for row in usable:
        part = old_assignment.get(row["video_id"])
        group = components[row["video_id"]]
        if part is not None and priority[part] > priority.get(locked.get(group), -1):
            locked[group] = part
    for row in unique.values():
        row["group_id"] = components[row["video_id"]]
        row["locked_split"] = locked.get(row["group_id"])
    manifest["videos"] = list(unique.values())
    # 3. Lưu danh sách đã lọc và chia nhóm trước khi ghi dữ liệu train.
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
                    "preprocessing_version": PREPROCESSING_VERSION,
                    "manifest_sha256": manifest_digest(manifest), "splits_sha256": file_sha256(root / "splits.json"),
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
    """Đọc các đoạn thuộc từng video; từ chối nếu nguồn hoặc cách chia đã đổi."""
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
    provenance = {"manifest_sha256": digest, "splits_sha256": file_sha256(root / "splits.json"),
                  "pose_weights_sha256": file_sha256(Path(cfg["pose"]["weights"]))}
    if (any(metadata.get(k) != v for k, v in provenance.items())
            or metadata.get("supervision") != "video_mil_max" or metadata.get("split") != name
            or metadata.get("preprocessing_version") != PREPROCESSING_VERSION
            or feature_settings(metadata["config"]) != feature_settings(cfg)):
        raise ValueError("Stale/incompatible video bags; rerun prepare")
    count, windows = len(data["y"]), len(data["X"])
    offsets = data["offsets"]
    if (data["X"].shape != (windows, cfg["sequence"]["length"], 51) or not np.isfinite(data["X"]).all()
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
    data.update(provenance=provenance, file_sha256=file_sha256(path))
    return data
