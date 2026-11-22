"""Chạy thử video/camera và vẽ khung xanh, vàng, đỏ.

Ví dụ từ backend: python -m vision.train.fall_lstm.utils.demo video --source video.mp4 --output ketqua.mp4
Phần đánh giá cả tập test nằm trong evaluation.py.
"""
import argparse
import json
from pathlib import Path
import time

import cv2

from ..core.data import write_json
from ..core.pose import PoseTracker, iter_video_samples, verify_pose_weights
from ..inference.runtime import FrameSampler, TemporalFallMonitor, detection_event


def draw_detections(frame, detections):
    """Chỉ vẽ khung; không phủ điểm khớp và số liệu kỹ thuật lên hình."""
    image = frame.copy()
    for detection in detections:
        x1, y1, x2, y2 = map(int, detection.bbox)
        color = (0, 200, 0)
        if detection.is_fall:
            color = (0, 0, 255)
        elif detection.suspected:
            color = (0, 180, 255)
        cv2.rectangle(image, (x1, y1), (x2, y2), color, 2)
    return image


def record_alerts(detections, timestamp, alerts):
    for detection in detections:
        if detection.alert:
            event = detection_event(detection, timestamp)
            alerts.append(event)
            print(json.dumps(event, ensure_ascii=False), flush=True)


def show_frame(frame, detections):
    """Trả về True khi người xem nhấn q để dừng."""
    cv2.imshow("YOLOv8-Pose + LSTM", draw_detections(frame, detections))
    return cv2.waitKey(1) & 0xFF == ord("q")


def make_report(source, predictor, monitor, alerts, duration, started, summary):
    report = {
        "source": str(source), "threshold": predictor.threshold, "alerts": alerts,
        "duration_seconds": duration, "processed_seconds": duration,
        "wall_seconds": time.monotonic() - started, "statistics": monitor.statistics,
        "has_valid_predictions": monitor.statistics["valid_inferences"] > 0,
        "has_usable_observations": monitor.statistics["valid_inferences"] > 0,
    }
    if summary is not None:
        write_json(summary, report)
    return report


def run_video(source, predictor, config, output=None, summary=None, display=False, max_seconds=None):
    """Đọc từng mẫu video -> lấy khớp -> dự đoán -> lưu khung kết quả."""
    verify_pose_weights(predictor, config)
    tracker = PoseTracker(config)
    monitor = TemporalFallMonitor(config, predictor)
    alerts = []
    writer = None
    duration = 0
    started = time.monotonic()
    fps = config["sequence"]["fps"]
    try:
        for timestamp, frame in iter_video_samples(source, fps):
            if max_seconds is not None and timestamp > max_seconds:
                break
            detections = monitor.update(timestamp, tracker.track(frame))
            record_alerts(detections, timestamp, alerts)
            duration = timestamp + 1 / fps
            if output is not None:
                if writer is None:
                    output.parent.mkdir(parents=True, exist_ok=True)
                    size = (frame.shape[1], frame.shape[0])
                    writer = cv2.VideoWriter(str(output), cv2.VideoWriter_fourcc(*"mp4v"), fps, size)
                    if not writer.isOpened():
                        raise RuntimeError(f"Không tạo được video: {output}")
                writer.write(draw_detections(frame, detections))
            if display and show_frame(frame, detections):
                break
    finally:
        if writer is not None:
            writer.release()
        if display:
            cv2.destroyAllWindows()
        tracker.reset()
    return make_report(source, predictor, monitor, alerts, duration, started, summary)


def run_camera(source, predictor, config, display=False, summary=None, max_seconds=None):
    from vision.app.stream.camera_stream import CameraStream
    verify_pose_weights(predictor, config)
    camera = CameraStream(source=source, fps=config["sequence"]["fps"])
    tracker = PoseTracker(config)
    monitor = TemporalFallMonitor(config, predictor)
    sampler = FrameSampler(config["sequence"]["fps"])
    alerts = []
    last_sample = None
    started = time.monotonic()
    try:
        camera.open()
        while max_seconds is None or time.monotonic() - started < max_seconds:
            frame = camera.read()
            now = time.monotonic()
            if frame is None:
                # Mất hình thì bỏ lịch sử; không tính thời gian đó là bất động.
                tracker.reset()
                monitor.reset()
                sampler.reset()
                time.sleep(.01)
                continue
            if not sampler.accept(now):
                continue
            if last_sample is not None and now - last_sample > config["runtime"]["track_timeout_seconds"]:
                tracker.reset()
                monitor.reset()
            last_sample = now
            detections = monitor.update(now - started, tracker.track(frame))
            record_alerts(detections, now - started, alerts)
            if display and show_frame(frame, detections):
                break
    except KeyboardInterrupt:
        pass
    finally:
        camera.release()
        tracker.reset()
        if display:
            cv2.destroyAllWindows()
    return make_report(source, predictor, monitor, alerts, time.monotonic() - started, started, summary)


def main(argv=None):
    from ..core.config import inference_config, load_config
    from ..core.model import FallPredictor
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", choices=["video", "camera", "replay"])
    parser.add_argument("--config")
    parser.add_argument("--checkpoint", type=Path)
    parser.add_argument("--source")
    parser.add_argument("--output", type=Path)
    parser.add_argument("--summary", type=Path)
    parser.add_argument("--display", action="store_true")
    parser.add_argument("--max-seconds", type=float)
    parser.add_argument("--split", choices=["train", "val", "test"], default="test")
    args = parser.parse_args(argv)
    requested = load_config(args.config)
    checkpoint = args.checkpoint or Path(requested["paths"]["model_dir"]) / "best.pt"
    predictor = FallPredictor(checkpoint, device=requested["training"]["device"])
    config = inference_config(predictor.config, requested)
    if args.mode == "video":
        if not args.source:
            parser.error("video cần --source")
        report = run_video(Path(args.source), predictor, config, args.output, args.summary, args.display, args.max_seconds)
    elif args.mode == "camera":
        source = args.source or "0"
        report = run_camera(int(source) if source.isdigit() else source, predictor, config,
                            args.display, args.summary, args.max_seconds)
    else:
        from ..inference.evaluation import run_replay
        report = run_replay(predictor, config, requested["paths"]["manifest"], requested["paths"]["splits"],
                            args.split, args.output or Path(requested["paths"]["report_dir"]) / f"{args.split}_alerts.json")
    print(json.dumps({key: value for key, value in report.items() if key != "videos"}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
