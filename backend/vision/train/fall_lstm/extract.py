"""Extract/cache tracked COCO17 poses. Run pilot before processing all clips."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import random
import time
from urllib.request import urlopen

import numpy as np

from .config import load_config, resolve_path
from .pose import PoseTracker, iter_video_samples

WEIGHTS_URL = "https://github.com/ultralytics/assets/releases/download/v8.3.0/yolov8s-pose.pt"


def file_sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def cache_path(cache_dir: Path, video_id: str) -> Path:
    return Path(cache_dir) / (hashlib.sha256(video_id.encode()).hexdigest()[:20] + ".npz")


def download_weights(config: dict):
    target = Path(config["pose"]["weights"])
    target.parent.mkdir(parents=True, exist_ok=True)
    if target.is_file():
        print(f"Đã có: {target} (sha256={file_sha256(target)})")
        return
    temporary = target.with_suffix(".download")
    try:
        with urlopen(WEIGHTS_URL, timeout=60) as response, temporary.open("wb") as output:
            while block := response.read(1024 * 1024):
                output.write(block)
        if temporary.stat().st_size < 1024 * 1024:
            raise ValueError("Trọng số tải về quá nhỏ.")
        temporary.replace(target)
    finally:
        temporary.unlink(missing_ok=True)
    print(f"Đã tải: {target} (sha256={file_sha256(target)})")


def select_pilot(videos: list[dict], seed: int = 42, per_class: int = 20) -> list[dict]:
    generator = random.Random(seed)
    selected = []
    for label in (0, 1):
        pool = sorted((v for v in videos if v["label"] == label), key=lambda v: v["video_id"])
        if len(pool) < per_class:
            raise ValueError(f"Cần ít nhất {per_class} video cho nhãn {label}.")
        selected.extend(generator.sample(pool, per_class))
    return selected


def extract_dataset(config: dict, mode: str, force: bool = False):
    import ultralytics
    import cv2
    manifest = json.loads(resolve_path(config, "manifest").read_text(encoding="utf-8"))
    videos = manifest["videos"]
    report_dir = resolve_path(config, "report_dir")
    report_dir.mkdir(parents=True, exist_ok=True)
    pilot_report = report_dir / "pilot_extraction.json"
    if mode == "pilot":
        videos = select_pilot(videos, config["training"]["seed"])
        (report_dir / "pilot_manifest.json").write_text(json.dumps({**manifest, "videos": videos}, ensure_ascii=False, indent=2), encoding="utf-8")
    elif not pilot_report.exists() or json.loads(pilot_report.read_text(encoding="utf-8")).get("completed") != 40:
        raise ValueError("Phải hoàn tất trích thử 20 video mỗi nhóm trước: extract pilot.")
    root = resolve_path(config, "dataset_root")
    cache_dir = resolve_path(config, "cache_dir")
    cache_dir.mkdir(parents=True, exist_ok=True)
    weights_sha = file_sha256(Path(config["pose"]["weights"]))
    settings = {"pose": config["pose"], "fps": config["sequence"]["fps"],
                "weights_sha256": weights_sha, "ultralytics": ultralytics.__version__,
                "opencv": cv2.__version__, "cache_version": 1}
    tracker = None
    results = []
    began = time.perf_counter()
    for index, video in enumerate(videos, 1):
        video_id = video["video_id"]
        path = (root / video.get("path", video_id)).resolve()
        if not path.is_relative_to(root.resolve()):
            raise ValueError(f"Video nằm ngoài dataset: {video_id}")
        target = cache_path(cache_dir, video_id)
        record = {"video_id": video_id, "label": video["label"]}
        started = time.perf_counter()
        try:
            stat = path.stat()
            fingerprint = {**settings, "video_id": video_id, "size": stat.st_size, "mtime_ns": stat.st_mtime_ns}
            if target.exists() and not force:
                try:
                    with np.load(target, allow_pickle=False) as data:
                        if json.loads(str(data["metadata"])) == fingerprint:
                            record.update(status="cached", sampled_frames=len(data["sampled_times"]), observations=len(data["times"]))
                        else:
                            record["status"] = "stale"
                except (ValueError, KeyError, OSError):
                    record["status"] = "corrupt_cache_reextract"
            if record.get("status") != "cached":
                if tracker is None:
                    tracker = PoseTracker(config)
                tracker.reset()
                sampled, times, ids, poses, boxes = [], [], [], [], []
                batch = []
                batch_times = []
                def flush_batch():
                    for stamp, observations in zip(batch_times, tracker.track_batch(batch)):
                        for person in observations:
                            times.append(stamp)
                            ids.append(person.track_id)
                            poses.append(person.keypoints)
                            boxes.append(person.bbox)
                    batch.clear()
                    batch_times.clear()
                for timestamp, frame in iter_video_samples(path, config["sequence"]["fps"]):
                    sampled.append(timestamp)
                    batch.append(frame)
                    batch_times.append(timestamp)
                    if len(batch) >= config.get("extraction", {}).get("batch_size", 16):
                        flush_batch()
                if batch:
                    flush_batch()
                if not sampled:
                    raise ValueError("Không có frame giải mã được.")
                temporary = target.with_suffix(".tmp.npz")
                np.savez_compressed(temporary, sampled_times=np.asarray(sampled, dtype=np.float64),
                                    times=np.asarray(times, dtype=np.float64),
                                    track_ids=np.asarray(ids, dtype=np.int64),
                                    keypoints=np.asarray(poses, dtype=np.float32).reshape(-1, 17, 3),
                                    boxes=np.asarray(boxes, dtype=np.float32).reshape(-1, 4),
                                    metadata=np.asarray(json.dumps(fingerprint, sort_keys=True)))
                temporary.replace(target)
                record.update(status="ok", sampled_frames=len(sampled), observations=len(times), tracks=len(set(ids)))
        except (ValueError, OSError, RuntimeError) as error:
            record.update(status="error", error=str(error))
        record["seconds"] = round(time.perf_counter() - started, 3)
        results.append(record)
        with (report_dir / f"{mode}_extraction_progress.jsonl").open("a", encoding="utf-8") as stream:
            stream.write(json.dumps(record, ensure_ascii=False) + "\n")
        print(f"[{index}/{len(videos)}] {record['status']}: {video_id}", flush=True)
        # Save a recoverable summary even if interrupted during the full run.
        if index % 20 == 0 or index == len(videos):
            summary = {"mode": mode, "requested": len(videos), "completed": index,
                       "seconds": round(time.perf_counter() - began, 2), "settings": settings,
                       "counts": {status: sum(r['status'] == status for r in results) for status in ("ok", "cached", "error")},
                       "results": results}
            (report_dir / f"{mode}_extraction.json").write_text(json.dumps(summary, ensure_ascii=False, indent=2), encoding="utf-8")
    return summary


def preview(config: dict, video_id: str, output: Path):
    """Render cached poses/IDs, without loading or pretending to have an LSTM."""
    import cv2
    manifest = json.loads(resolve_path(config, "manifest").read_text(encoding="utf-8"))
    rows = {r["video_id"]: r for r in manifest["videos"]}
    if video_id not in rows:
        raise ValueError(f"Không có video_id: {video_id}")
    source = resolve_path(config, "dataset_root") / rows[video_id]["path"]
    archive = cache_path(resolve_path(config, "cache_dir"), video_id)
    writer = None
    count = 0
    output.parent.mkdir(parents=True, exist_ok=True)
    with np.load(archive, allow_pickle=False) as cache:
        times, ids, poses, boxes = cache["times"], cache["track_ids"], cache["keypoints"], cache["boxes"]
        cursor = 0
        try:
            for timestamp, frame in iter_video_samples(source, config["sequence"]["fps"]):
                if writer is None:
                    writer = cv2.VideoWriter(str(output), cv2.VideoWriter_fourcc(*"mp4v"), 15,
                                             (frame.shape[1], frame.shape[0]))
                    if not writer.isOpened():
                        raise ValueError(f"Không ghi được: {output}")
                while cursor < len(times) and times[cursor] <= timestamp + 1e-5:
                    x1, y1, x2, y2 = map(int, boxes[cursor])
                    cv2.rectangle(frame, (x1, y1), (x2, y2), (0, 220, 0), 2)
                    cv2.putText(frame, f"ID {ids[cursor]}", (max(0, x1), max(20, y1 - 8)),
                                cv2.FONT_HERSHEY_SIMPLEX, .6, (0, 220, 0), 2)
                    for x, y, confidence in poses[cursor]:
                        if confidence >= config["quality"]["min_keypoint_conf"]:
                            cv2.circle(frame, (int(x), int(y)), 2, (0, 255, 255), -1)
                    cursor += 1
                cv2.putText(frame, f"{timestamp:.2f}s - POSE REVIEW ONLY", (8, frame.shape[0] - 10),
                            cv2.FONT_HERSHEY_SIMPLEX, .5, (0, 220, 255), 1)
                writer.write(frame)
                count += 1
        finally:
            if writer is not None:
                writer.release()
    print(f"{output}: {count} frames (15 FPS), chỉ khớp/ID, chưa có dự đoán LSTM")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("command", choices=("download-weights", "pilot", "all", "preview"))
    parser.add_argument("--config")
    parser.add_argument("--force", action="store_true", help="Trích lại dù cache còn hợp lệ")
    parser.add_argument("--video-id", help="Đường dẫn tương đối có trong manifest")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    cfg = load_config(args.config)
    if args.command == "download-weights":
        download_weights(cfg)
    elif args.command == "preview":
        if not args.video_id or not args.output:
            parser.error("preview cần --video-id và --output")
        preview(cfg, args.video_id, args.output)
    else:
        extract_dataset(cfg, args.command, args.force)


if __name__ == "__main__":
    main()
