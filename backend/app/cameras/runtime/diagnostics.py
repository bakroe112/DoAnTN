"""JSON snapshots of camera detections."""
import math


def finite_number(value):
    value = float(value)
    return round(value, 3) if math.isfinite(value) else 0.0


def detection_payload(results, frame, detector, captured_at, processing_ms, sample_fps):
    return {
        "pipeline_version": 2,
        "detection_mode": "rules",
        "sequence": dict(detector.config["sequence"]),
        "captured_at": captured_at,
        "frame_width": int(frame.shape[1]), "frame_height": int(frame.shape[0]),
        "processing_ms": round(processing_ms, 1), "sample_fps": round(sample_fps, 1),
        "min_keypoint_conf": detector.config["quality"]["min_keypoint_conf"],
        "statistics": dict(detector.monitor.statistics),
        "tracks": [{
            "track_id": result.track_id,
            "bbox": [finite_number(value) for value in result.bbox],
            "keypoints": [[finite_number(value) for value in point] for point in result.keypoints],
            "confidence": None,
            "is_fall": result.is_fall, "suspected": result.suspected,
            "motion_score": None, "still_seconds": 0.0, "suspect_threshold": 0.0,
            "reason": result.reason,
            "torso_angle_degrees": result.torso_angle_degrees,
            "hip_drop_ratio": result.hip_drop_ratio,
            "confirmation_seconds": result.confirmation_seconds,
        } for result in results[:64]],
    }
