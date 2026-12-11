"""Run the fall rules against a camera or video."""
import argparse
import time
from pathlib import Path

import cv2

from .detector.fall_detector import FallDetector
from .detector.pose import iter_video_samples
from .stream.camera_stream import CameraStream


def draw_detections(frame, detections):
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


def print_detections(detections, trace):
    if trace:
        measurements = [{
            "id": detection.track_id,
            "reason": detection.reason,
            "angle": detection.torso_angle_degrees,
            "hip_drop": detection.hip_drop_ratio,
            "bbox": tuple(round(coord, 1) for coord in detection.bbox),
        } for detection in detections]
        print(f"[Pose] {measurements}", flush=True)
    for detection in detections:
        if detection.alert:
            print(f"[Fall] ID {detection.track_id} | {detection.reason} | {detection.message}", flush=True)


def run_camera(detector, source, trace):
    source = int(source) if source.isdecimal() else source
    camera = CameraStream(source=source, width=640, height=480, fps=30)
    displayed = []
    print("YOLOv8s-Pose + fall rules. Press q to quit.")
    try:
        camera.open()
        while True:
            frame = camera.read()
            if frame is None:
                detector.reset()
                displayed = []
                time.sleep(0.01)
            else:
                previous_sample = detector.last_sample
                detections = detector.detect(frame)
                if detector.last_sample != previous_sample:
                    displayed = detections
                    print_detections(detections, trace)
                cv2.imshow("Fall Detection", draw_detections(frame, displayed))
            if cv2.waitKey(1) & 0xFF == ord("q"):
                break
    finally:
        camera.release()
        cv2.destroyAllWindows()


def run_video(detector, source, output, display, trace):
    fps = detector.config["sequence"]["fps"]
    writer = None
    try:
        for timestamp, frame in iter_video_samples(source, fps):
            detections = detector.detect(frame, timestamp)
            print_detections(detections, trace)
            if output is None and not display:
                continue
            annotated = draw_detections(frame, detections)
            if output is not None:
                if writer is None:
                    output.parent.mkdir(parents=True, exist_ok=True)
                    size = (frame.shape[1], frame.shape[0])
                    writer = cv2.VideoWriter(str(output), cv2.VideoWriter_fourcc(*"mp4v"), fps, size)
                    if not writer.isOpened():
                        raise RuntimeError(f"Cannot write video: {output}")
                writer.write(annotated)
            if display:
                cv2.imshow("Fall Detection", annotated)
                if cv2.waitKey(1) & 0xFF == ord("q"):
                    break
    finally:
        if writer is not None:
            writer.release()
        if display:
            cv2.destroyAllWindows()


def main(argv=None, *, default_camera_source="0"):
    parser = argparse.ArgumentParser(description=__doc__)
    sources = parser.add_subparsers(dest="mode", required=True)
    camera = sources.add_parser("camera")
    camera.add_argument("--source", default=default_camera_source, help="Webcam index or stream URL")
    video = sources.add_parser("video")
    video.add_argument("--source", required=True, type=Path)
    video.add_argument("--output", type=Path)
    video.add_argument("--display", action="store_true")
    for command in (camera, video):
        command.add_argument("--config", type=Path)
        command.add_argument("--trace", action="store_true", help="Print posture measurements")
    args = parser.parse_args(argv)
    detector = FallDetector(args.config)
    if args.mode == "camera":
        run_camera(detector, args.source, args.trace)
    else:
        run_video(detector, args.source, args.output, args.display, args.trace)


if __name__ == "__main__":
    main()
