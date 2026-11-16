"""Video/camera demo and full-timeline cached replay with a frozen threshold."""
from __future__ import annotations

import argparse
import hashlib
import json
from pathlib import Path
import time
from types import SimpleNamespace

import numpy as np

from .runtime import ALERT_MESSAGE, LOW_POSTURE_MESSAGE, FrameSampler, TemporalFallMonitor


def detection_event(detection, timestamp: float) -> dict:
    return {"time": float(timestamp), "track_id": detection.track_id,
            "probability": detection.confidence, "message": detection.message,
            "kind": "prolonged_low" if detection.needs_check else "fall",
            "reason": detection.reason}


def _write_json(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")


def verify_pose_weights(predictor, config: dict) -> str:
    """The pose extractor used online must match the trained feature source."""
    from .extract import file_sha256

    expected = predictor.checkpoint.get("provenance", {}).get("pose_weights_sha256")
    if not expected:
        raise ValueError("Checkpoint is missing pose-weights provenance; retrain with preparation metadata.")
    actual = file_sha256(Path(config["pose"]["weights"]))
    if actual != expected:
        raise ValueError("Pose weights changed since training; restore the trained YOLOv8-Pose weights.")
    return actual


def _coverage(monitor: TemporalFallMonitor, duration: float) -> dict:
    def covered(intervals):
        # A frame can be covered by both branches; count their union once.
        total, previous_end = 0.0, 0.0
        for start, end in sorted(intervals):
            start, end = max(0, start, previous_end), min(duration, end)
            total += max(0, end - start)
            previous_end = max(previous_end, end)
        return total
    input_seconds = covered(monitor.scored_intervals)
    active_seconds = covered(monitor.monitoring_intervals + monitor.geometry_monitoring_intervals)
    eligible_seconds = covered(monitor.alert_eligible_intervals + monitor.geometry_alert_eligible_intervals)
    return {"input_window_covered_seconds": input_seconds, "monitoring_active_seconds": active_seconds,
            "alert_eligible_seconds": eligible_seconds,
            "model_monitoring_active_seconds": covered(monitor.monitoring_intervals),
            "geometry_monitoring_active_seconds": covered(monitor.geometry_monitoring_intervals),
            "geometry_alert_eligible_seconds": covered(monitor.geometry_alert_eligible_intervals),
            "monitoring_coverage_fraction": active_seconds / duration if duration else 0,
            "alert_eligible_fraction": eligible_seconds / duration if duration else 0,
            "has_valid_predictions": monitor.statistics["valid_inferences"] > 0,
            "has_usable_observations": monitor.statistics["valid_inferences"] > 0 or monitor.statistics["geometry_samples"] > 0}


def replay_cache(cache_path: Path, predictor, config: dict) -> dict:
    """Replay every sampled frame, including frames with no tracked person."""
    monitor = TemporalFallMonitor(config, predictor)
    alerts, check_alerts = [], []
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
                    target = check_alerts if detection.needs_check else alerts
                    target.append(detection_event(detection, timestamp))
        if cursor != len(times):
            raise ValueError(f"Unconsumed observations in {cache_path}")
        duration = float(sampled_times[-1] + 1 / config["sequence"]["fps"]) if len(sampled_times) else 0
    return {"duration_seconds": duration, **_coverage(monitor, duration),
            "alerts": alerts, "check_alerts": check_alerts, "statistics": monitor.statistics}


def draw_detections(frame: np.ndarray, detections: list) -> np.ndarray:
    import cv2

    image = frame.copy()
    active = False
    fall_active = False
    for detection in detections:
        x1, y1, x2, y2 = map(int, detection.bbox)
        color = (0, 0, 255) if detection.is_fall else (0, 180, 255) if detection.suspected else (0, 200, 0)
        confidence = "warming up / insufficient pose" if detection.confidence is None else f"P(Fall)={detection.confidence:.2f}"
        state = "CONFIRMED" if detection.is_fall else "NEEDS CHECK" if detection.needs_check else "CHECKING" if detection.suspected else "TRACKING"
        cv2.rectangle(image, (x1, y1), (x2, y2), color, 2)
        cv2.putText(image, f"ID {detection.track_id} {state} {confidence}", (max(0, x1), max(18, y1 - 7)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.45, color, 1, cv2.LINE_AA)
        debug = f"low={int(detection.low_pose)} descent={int(detection.descended)} {detection.low_seconds:.1f}s {detection.reason or ''}"
        cv2.putText(image, debug, (max(0, x1), min(image.shape[0] - 5, y2 + 16)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.4, color, 1, cv2.LINE_AA)
        for x, y, confidence in detection.keypoints:
            if confidence >= 0.3:
                cv2.circle(image, (int(x), int(y)), 2, (255, 255, 0), -1)
        active = active or detection.is_fall or detection.needs_check
        fall_active = fall_active or detection.is_fall
    if active:
        # Pillow's TrueType renderer supports the Vietnamese message in a video.
        from PIL import Image, ImageDraw, ImageFont

        rgb = Image.fromarray(cv2.cvtColor(image, cv2.COLOR_BGR2RGB))
        draw = ImageDraw.Draw(rgb)
        font = None
        for candidate in ("C:/Windows/Fonts/arial.ttf", "DejaVuSans.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"):
            try:
                font = ImageFont.truetype(candidate, max(13, min(22, image.shape[1] // 42)))
                break
            except OSError:
                pass
        if font is None:
            font = ImageFont.load_default()
        lines, line = [], ""
        for word in (ALERT_MESSAGE if fall_active else LOW_POSTURE_MESSAGE).split():
            candidate = f"{line} {word}".strip()
            if line and draw.textlength(candidate, font=font) > image.shape[1] - 12:
                lines.append(line)
                line = word
            else:
                line = candidate
        lines.append(line)
        message = "\n".join(lines)
        bounds = draw.multiline_textbbox((6, 6), message, font=font, spacing=3)
        draw.rectangle((0, 0, min(image.shape[1], bounds[2] + 12), bounds[3] + 8), fill=(150, 0, 0))
        draw.multiline_text((6, 6), message, font=font, fill=(255, 255, 255), spacing=3)
        image = cv2.cvtColor(np.asarray(rgb), cv2.COLOR_RGB2BGR)
    return image


def run_video(source: Path, predictor, config: dict, output: Path | None = None,
              summary: Path | None = None, display: bool = False, max_seconds: float | None = None) -> dict:
    import cv2
    from .pose import PoseTracker, iter_video_samples

    verify_pose_weights(predictor, config)
    tracker = PoseTracker(config)
    monitor = TemporalFallMonitor(config, predictor)
    writer = None
    alerts, check_alerts = [], []
    last_timestamp = None
    started = time.monotonic()
    try:
        for timestamp, frame in iter_video_samples(source, config["sequence"]["fps"]):
            if max_seconds is not None and timestamp > max_seconds:
                break
            detections = monitor.update(timestamp, tracker.track(frame))
            last_timestamp = timestamp
            for detection in detections:
                if detection.alert:
                    event = detection_event(detection, timestamp)
                    (check_alerts if detection.needs_check else alerts).append(event)
                    print(json.dumps(event, ensure_ascii=False), flush=True)
            rendered = draw_detections(frame, detections)
            if output is not None:
                if writer is None:
                    output.parent.mkdir(parents=True, exist_ok=True)
                    writer = cv2.VideoWriter(str(output), cv2.VideoWriter_fourcc(*"mp4v"),
                                             float(config["sequence"]["fps"]), (frame.shape[1], frame.shape[0]))
                    if not writer.isOpened():
                        raise RuntimeError(f"Cannot create output video: {output}")
                writer.write(rendered)
            if display:
                try:
                    cv2.imshow("YOLOv8-Pose + LSTM", rendered)
                    if cv2.waitKey(1) & 0xFF == ord("q"):
                        break
                except cv2.error as exc:
                    raise RuntimeError("OpenCV hiện tại không có GUI. Chạy bỏ --display và dùng --output để xem MP4.") from exc
    finally:
        if writer is not None:
            writer.release()
        if display:
            try:
                cv2.destroyAllWindows()
            except cv2.error:
                pass
        tracker.reset()
    duration = 0 if last_timestamp is None else last_timestamp + 1 / config["sequence"]["fps"]
    report = {"source": str(source), "threshold": predictor.threshold, "alerts": alerts,
              "check_alerts": check_alerts,
              "processed_seconds": duration, "duration_seconds": duration, **_coverage(monitor, duration),
              "wall_seconds": time.monotonic() - started, "statistics": monitor.statistics}
    if summary is not None:
        _write_json(summary, report)
    return report


def run_camera(source: int | str, predictor, config: dict, display: bool = False,
               summary: Path | None = None, max_seconds: float | None = None) -> dict:
    import cv2
    from vision.app.stream.camera_stream import CameraStream
    from .pose import PoseTracker

    verify_pose_weights(predictor, config)
    camera = CameraStream(source=source, fps=int(config["sequence"]["fps"]))
    tracker = PoseTracker(config)
    monitor = TemporalFallMonitor(config, predictor)
    alerts, check_alerts = [], []
    started = time.monotonic()
    sampler = FrameSampler(config["sequence"]["fps"])
    last_sample = None
    try:
        camera.open()
        while max_seconds is None or time.monotonic() - started < max_seconds:
            frame = camera.read()
            now = time.monotonic()
            if frame is None:
                # Reset immediately after a capture failure or reconnect.
                tracker.reset()
                monitor.reset()
                sampler.reset()
                time.sleep(0.01)
                continue
            if not sampler.accept(now):
                continue
            if last_sample is not None and now - last_sample > config.get("runtime", {}).get("max_gap_seconds", 0.25):
                tracker.reset()
                monitor.reset()
            last_sample = now
            detections = monitor.update(now - started, tracker.track(frame))
            for detection in detections:
                if detection.alert:
                    event = detection_event(detection, now - started)
                    (check_alerts if detection.needs_check else alerts).append(event)
                    print(json.dumps(event, ensure_ascii=False), flush=True)
            if display:
                try:
                    cv2.imshow("YOLOv8-Pose + LSTM", draw_detections(frame, detections))
                    if cv2.waitKey(1) & 0xFF == ord("q"):
                        break
                except cv2.error as exc:
                    raise RuntimeError("OpenCV hiện tại không có GUI. Chạy bỏ --display để nhận cảnh báo JSON.") from exc
    except KeyboardInterrupt:
        pass
    finally:
        camera.release()
        tracker.reset()
        if display:
            try:
                cv2.destroyAllWindows()
            except cv2.error:
                pass
    duration = time.monotonic() - started
    report = {"source": str(source), "threshold": predictor.threshold, "alerts": alerts,
              "check_alerts": check_alerts,
              "wall_seconds": duration, **_coverage(monitor, duration), "statistics": monitor.statistics}
    if summary is not None:
        _write_json(summary, report)
    return report


def run_replay(predictor, config: dict, manifest_path: Path, split_path: Path, split: str, output: Path) -> dict:
    import cv2
    import ultralytics
    from .data import load_manifest, manifest_digest, validate_split
    from .extract import file_sha256

    weights_sha = verify_pose_weights(predictor, config)
    manifest = load_manifest(manifest_path)
    splits = json.loads(split_path.read_text(encoding="utf-8"))
    validate_split(manifest, splits)
    provenance = predictor.checkpoint.get("provenance", {})
    if provenance.get("manifest_sha256") != manifest_digest(manifest) or provenance.get("splits_sha256") != file_sha256(split_path):
        raise ValueError("Replay manifest/splits differ from checkpoint; use its original reviewed held-out videos.")
    selected_ids = set(splits["splits"].get(split, []))
    if not selected_ids:
        raise ValueError(f"No videos in split {split!r}; use the group-reviewed split manifest")
    results, missing = [], []
    negative_alerts = 0
    negative_duration = 0.0
    negative_input_seconds = 0.0
    negative_active_seconds = 0.0
    negative_eligible_seconds = 0.0
    negative_videos = 0
    negative_videos_with_valid_predictions = 0
    negative_videos_with_usable_observations = 0
    negative_videos_with_alert = 0
    extraction_settings = {"pose": config["pose"], "fps": config["sequence"]["fps"], "weights_sha256": weights_sha,
                           "ultralytics": ultralytics.__version__, "opencv": cv2.__version__, "cache_version": 1}
    dataset_root = Path(config["paths"]["dataset_root"]).resolve()
    for video in manifest["videos"]:
        if video["video_id"] not in selected_ids:
            continue
        cache_path = Path(config["paths"]["cache_dir"]) / (hashlib.sha256(video["video_id"].encode()).hexdigest()[:20] + ".npz")
        if not cache_path.is_file():
            missing.append(video["video_id"])
            continue
        source = (dataset_root / video["path"]).resolve()
        if not source.is_relative_to(dataset_root):
            raise ValueError(f"Video outside dataset root: {video['video_id']}")
        stat = source.stat()
        expected = {**extraction_settings, "video_id": video["video_id"], "size": stat.st_size, "mtime_ns": stat.st_mtime_ns}
        if video.get("size_bytes") != stat.st_size or video.get("mtime_ns") != stat.st_mtime_ns:
            raise ValueError(f"Source changed after review: {video['video_id']}")
        with np.load(cache_path, allow_pickle=False) as cache:
            if "metadata" not in cache or json.loads(str(cache["metadata"])) != expected:
                raise ValueError(f"Stale/incompatible pose cache; rerun extract: {video['video_id']}")
        report = replay_cache(cache_path, predictor, config)
        report.update({"video_id": video["video_id"], "label": video["label"]})
        results.append(report)
        if video["label"] == 0:
            negative_videos += 1
            negative_alerts += len(report["alerts"])
            negative_duration += report["duration_seconds"]
            negative_input_seconds += report["input_window_covered_seconds"]
            negative_active_seconds += report["monitoring_active_seconds"]
            negative_eligible_seconds += report["alert_eligible_seconds"]
            negative_videos_with_valid_predictions += report["has_valid_predictions"]
            negative_videos_with_usable_observations += report["has_usable_observations"]
            negative_videos_with_alert += bool(report["alerts"])
    report = {"split": split, "threshold": predictor.threshold, "threshold_source": "frozen checkpoint / validation",
              "negative_videos": negative_videos, "negative_seconds": negative_duration,
              "negative_videos_with_valid_predictions": negative_videos_with_valid_predictions,
              "negative_videos_with_usable_observations": negative_videos_with_usable_observations,
              "excluded_negative_videos_without_usable_observations": negative_videos - negative_videos_with_usable_observations,
              "negative_input_window_covered_seconds": negative_input_seconds,
              "negative_monitoring_active_seconds": negative_active_seconds,
              "negative_alert_eligible_seconds": negative_eligible_seconds,
              "negative_monitoring_coverage_fraction": negative_active_seconds / negative_duration if negative_duration else 0,
              "negative_alert_eligible_fraction": negative_eligible_seconds / negative_duration if negative_duration else 0,
              "false_alerts": negative_alerts, "negative_videos_with_false_alerts": negative_videos_with_alert,
              "false_alerts_per_alert_eligible_hour": negative_alerts / (negative_eligible_seconds / 3600) if negative_eligible_seconds else None,
              "missing_caches": missing, "complete": not missing, "videos": results,
              "limitations": "Short dataset videos do not validate long-term inactivity or field reliability."}
    _write_json(output, report)
    return report


def main(argv: list[str] | None = None) -> None:
    from .config import inference_config, load_config
    from .model import FallPredictor

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["video", "camera", "replay"])
    parser.add_argument("--config")
    parser.add_argument("--checkpoint", type=Path)
    parser.add_argument("--source", help="Video path, camera number, or RTSP URL")
    parser.add_argument("--output", type=Path)
    parser.add_argument("--summary", type=Path)
    parser.add_argument("--display", action="store_true")
    parser.add_argument("--max-seconds", type=float)
    parser.add_argument("--split", choices=["train", "val", "test"], default="test")
    args = parser.parse_args(argv)
    requested = load_config(args.config)
    checkpoint = args.checkpoint or Path(requested["paths"]["model_dir"]) / "best.pt"
    try:
        predictor = FallPredictor(checkpoint, device=requested.get("training", {}).get("device", "auto"))
    except (FileNotFoundError, ValueError, RuntimeError) as error:
        parser.exit(2, f"{error}\n")
    # The trained sampling/normalization/pose settings belong to the checkpoint.
    config = inference_config(predictor.config, requested)
    if args.mode == "video":
        if not args.source:
            parser.error("video requires --source")
        report = run_video(Path(args.source), predictor, config, args.output, args.summary, args.display, args.max_seconds)
    elif args.mode == "camera":
        source = args.source or "0"
        report = run_camera(int(source) if source.isdigit() else source, predictor, config,
                            args.display, args.summary, args.max_seconds)
    else:
        report = run_replay(predictor, config, Path(requested["paths"]["manifest"]),
                            Path(requested["paths"]["splits"]), args.split,
                            args.output or Path(requested["paths"]["report_dir"]) / f"{args.split}_alerts.json")
    # Avoid printing every cached timeline to the console.
    print(json.dumps({key: value for key, value in report.items() if key != "videos"}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
