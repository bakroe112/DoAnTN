"""JSON snapshots of actual model output; no video frames or camera credentials."""
import math


def finite_number(value):
    value = float(value)
    return round(value, 3) if math.isfinite(value) else 0.0


def detection_payload(results, frame, detector, captured_at, processing_ms, sample_fps):
    return {
        "pipeline_version": 2,
        "model_version": detector.predictor.checkpoint["format_version"],
        "sequence": dict(detector.config["sequence"]),
        "captured_at": captured_at,
        "frame_width": int(frame.shape[1]), "frame_height": int(frame.shape[0]),
        "processing_ms": round(processing_ms, 1), "sample_fps": round(sample_fps, 1),
        "threshold": detector.predictor.threshold,
        "motion_threshold": detector.config["alert"]["motion_threshold"],
        "min_keypoint_conf": detector.config.get("quality", {}).get("min_keypoint_conf", .3),
        "statistics": dict(detector.monitor.statistics),
        "tracks": [{
            "track_id": result.track_id,
            "bbox": [finite_number(value) for value in result.bbox],
            "keypoints": [[finite_number(value) for value in point] for point in result.keypoints],
            "confidence": None if result.confidence is None else finite_number(result.confidence),
            "is_fall": result.is_fall, "suspected": result.suspected,
            "motion_score": result.motion_score, "still_seconds": round(result.still_seconds, 1),
            "suspect_threshold": result.suspect_threshold,
            "reason": result.reason,
        } for result in results[:64]],
    }
