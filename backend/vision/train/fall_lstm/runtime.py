"""Per-person temporal inference and a separate, conservative alert gate.

Times are seconds in one monotonic clock (video timestamps for files).  A missing
pose never becomes a positive observation.  No state crosses a tracking gap.
"""
from __future__ import annotations

from collections import deque
from dataclasses import dataclass
import math
from typing import Protocol

import numpy as np


ALERT_MESSAGE = "Phát hiện dấu hiệu ngã, vui lòng kiểm tra người đó"
LOW_POSTURE_MESSAGE = "Người nằm thấp kéo dài, vui lòng kiểm tra (chưa quan sát được cú ngã)"


def confirmation_delay(config: dict) -> float:
    period = int(config.get("runtime", {}).get("inference_stride", 3)) / float(config["sequence"]["fps"])
    alert = config.get("alert", {})
    periods = max(math.ceil((float(alert.get("confirm_seconds", .6)) - 1e-8) / period),
                  int(alert.get("confirm_predictions", 3)) - 1)
    return periods * period


class FrameSampler:
    """Select arriving frames on a fixed FPS grid while keeping their real times.

    A small arrival tolerance accommodates camera clock jitter. The grid advances
    from its original origin, so a late frame does not shift every later target.
    This never generates a frame or timestamps a duplicated pose.
    """

    def __init__(self, fps: float):
        if not np.isfinite(fps) or fps <= 0:
            raise ValueError("fps must be positive")
        self.period = 1 / float(fps)
        self.reset()

    def reset(self) -> None:
        self.next_sample: float | None = None
        self.last_arrival: float | None = None

    def accept(self, timestamp: float) -> bool:
        if not np.isfinite(timestamp):
            raise ValueError("timestamp must be finite")
        if self.last_arrival is not None and timestamp <= self.last_arrival:
            raise ValueError("timestamps must strictly increase")
        self.last_arrival = timestamp
        if self.next_sample is None:
            self.next_sample = timestamp + self.period
            return True
        if timestamp < self.next_sample - min(0.005, self.period * 0.1):
            return False
        periods = max(1, int(np.floor((timestamp - self.next_sample) / self.period)) + 1)
        self.next_sample += periods * self.period
        return True


class Predictor(Protocol):
    threshold: float

    def predict(self, raw: np.ndarray) -> float | None: ...


@dataclass
class GateResult:
    confirmed: bool = False
    alert: bool = False
    suspected: bool = False
    needs_check: bool = False
    reason: str | None = None


class AlertGate:
    """Combine model evidence, observed collapse, and prolonged-low checks.

    A fall can be confirmed by repeated model positives or a persistent low pose
    after descent. Without descent, prolonged low posture only requests a check.
    Recovery clears the latch; cooldown survives recovery.
    """

    def __init__(self, config: dict, threshold: float):
        self.config = config
        self.threshold = threshold
        self.last_alert = -float("inf")
        self.confirmed = False
        self.low_since: float | None = None
        self.low_observations = 0
        self.first_positive: float | None = None
        self.positives = 0
        self.last_positive: float | None = None
        self.valid_low_prediction = False
        self.check_latched = False
        self.confirmed_reason: str | None = None

    def cancel_suspicion(self) -> None:
        self.first_positive = None
        self.last_positive = None
        self.positives = 0

    def update(
        self, timestamp: float, probability: float | None, low: bool, descended: bool,
    ) -> GateResult:
        if not low:
            self.low_since = None
            self.low_observations = 0
            self.confirmed = False
            self.cancel_suspicion()
            self.valid_low_prediction = False
            self.check_latched = False
            self.confirmed_reason = None
            return GateResult()
        if self.low_since is None:
            self.low_since = timestamp
        self.low_observations += 1
        if self.confirmed:
            return GateResult(confirmed=True, reason=self.confirmed_reason)
        low_seconds = timestamp - self.low_since
        cooled_down = timestamp - self.last_alert >= float(self.config.get("cooldown_seconds", 10))
        valid_probability = probability is not None and np.isfinite(probability) and 0 <= probability <= 1
        self.valid_low_prediction = self.valid_low_prediction or valid_probability
        # Geometry runs on real arrival times, even if the source is too slow
        # for the trained 15 FPS sequence. Require repeated reliable low poses
        # after an observed collapse; missing/invalid poses reset this evidence.
        if (descended
                and self.low_observations >= int(self.config.get("min_geometry_observations", 10))
                and low_seconds + 1e-8 >= float(self.config.get("persistent_low_seconds", 2.0))):
            self.confirmed = True
            self.confirmed_reason = ("descent_persistent_low" if self.valid_low_prediction
                                     else "geometry_descent_persistent_low")
            if cooled_down:
                self.last_alert = timestamp
            self.cancel_suspicion()
            return GateResult(confirmed=True, alert=cooled_down, reason=self.confirmed_reason)
        # With no pre-fall view, report a welfare check, not a confirmed fall.
        if low_seconds + 1e-8 >= float(self.config.get("unobserved_low_seconds", 5.0)):
            alert = not self.check_latched and cooled_down
            if alert:
                self.last_alert = timestamp
                self.check_latched = True
            return GateResult(alert=alert, suspected=True, needs_check=True, reason="prolonged_low")
        if not descended:
            self.cancel_suspicion()
            return GateResult(suspected=True, reason="low_without_descent")
        if probability is None:
            return GateResult(suspected=True, reason="waiting_for_sequence")
        if not valid_probability or probability < self.threshold:
            self.cancel_suspicion()
            return GateResult(suspected=True, reason="waiting_for_persistent_low")
        # Do not count stale positive predictions separated by a long gap.
        max_gap = float(self.config.get("max_confirmation_gap_seconds", 0.6))
        if self.last_positive is not None and timestamp - self.last_positive > max_gap:
            self.cancel_suspicion()
        if self.first_positive is None:
            self.first_positive = timestamp
        self.last_positive = timestamp
        self.positives += 1
        seconds = float(self.config.get("confirm_seconds", 0.6))
        enough_time = timestamp - max(self.low_since, self.first_positive) + 1e-8 >= seconds
        enough_predictions = self.positives >= int(self.config.get("confirm_predictions", 3))
        if enough_time and enough_predictions:
            self.confirmed = True
            self.confirmed_reason = "lstm_descent"
            if cooled_down:
                self.last_alert = timestamp
            self.cancel_suspicion()
            return GateResult(confirmed=True, alert=cooled_down, reason=self.confirmed_reason)
        return GateResult(suspected=True, reason="confirming_lstm")


@dataclass
class FallDetection:
    track_id: int
    confidence: float | None
    bbox: tuple[float, float, float, float]
    keypoints: np.ndarray
    is_fall: bool = False
    alert: bool = False
    suspected: bool = False
    low_pose: bool = False
    message: str | None = None
    needs_check: bool = False
    reason: str | None = None
    descended: bool = False
    low_seconds: float = 0.0


@dataclass
class PoseGeometry:
    low: bool
    hip_y: float
    scale: float
    shoulder_y: float
    height: float
    width: float
    torso_length: float
    foot_y: float | None


@dataclass
class _Track:
    poses: deque
    times: deque
    geometry: deque
    gate: AlertGate
    last_seen: float
    samples: int = 0
    confidence: float | None = None
    descent_until: float = -float("inf")
    descent_origin: PoseGeometry | None = None
    valid_since: float | None = None
    geometry_since: float | None = None
    geometry_samples: int = 0


def _merge_interval(intervals: list[list[float]], start: float, end: float) -> None:
    if end <= start:
        return
    if intervals and start <= intervals[-1][1] + 1e-8:
        intervals[-1][0] = min(start, intervals[-1][0])
        intervals[-1][1] = max(end, intervals[-1][1])
    else:
        intervals.append([start, end])


def pose_geometry(keypoints: np.ndarray, bbox: np.ndarray, config: dict) -> PoseGeometry | None:
    """Measure the visible torso without requiring both sides to be unoccluded.

    Image y grows downward.  A wide box or a near-horizontal torso is evidence
    of a low/lying posture; neither alone is enough to issue an alert.
    """
    kp = np.asarray(keypoints)
    box = np.asarray(bbox)
    if kp.shape != (17, 3) or box.shape != (4,) or not np.isfinite(kp).all() or not np.isfinite(box).all():
        return None
    threshold = float(config.get("min_keypoint_conf", 0.3))
    shoulders = kp[[5, 6]][kp[[5, 6], 2] >= threshold]
    hips = kp[[11, 12]][kp[[11, 12], 2] >= threshold]
    if not len(shoulders) or not len(hips):
        return None
    width, height = box[2] - box[0], box[3] - box[1]
    if width <= 0 or height <= 1:
        return None
    shoulder = shoulders[:, :2].mean(axis=0)
    hip = hips[:, :2].mean(axis=0)
    torso = hip - shoulder
    torso_length = float(np.linalg.norm(torso))
    if torso_length < 1:
        return None
    # A bent person can satisfy this test briefly; recovery cancels the gate.
    horizontal = abs(float(torso[0])) >= abs(float(torso[1])) * 1.1
    ratio = float(width / height)
    feet = kp[[15, 16]][kp[[15, 16], 2] >= threshold]
    foot_y = float(feet[:, 1].mean()) if len(feet) else None
    # Falling toward the camera can leave a narrow, vertically aligned box,
    # with the shoulders below the hips in image coordinates.
    inverted = (float(torso[1]) < -torso_length * 0.2 and foot_y is not None
                and float(hip[1]) >= foot_y - height * 0.2)
    low = ratio >= float(config.get("low_bbox_ratio", 1.1)) or (horizontal and ratio >= 0.65) or inverted
    return PoseGeometry(low, float(hip[1]), float(max(height, torso_length * 2.5)),
                        float(shoulder[1]), float(height), float(width), torso_length,
                        foot_y)


def depth_low_pose(current: PoseGeometry, origin: PoseGeometry, config: dict) -> bool:
    """A foreshortened fall can remain tall/narrow in the camera image.

    Compare with this person's observed upright pose. Uniform shrinking while
    walking away, upright sitting/squatting, and bending with stationary hips
    must not supply this evidence. Visible feet anchor the comparison.
    """
    if current.foot_y is None or origin.foot_y is None:
        return False
    return (
        current.height / origin.height <= float(config.get("depth_max_height_ratio", 0.7))
        and current.torso_length / origin.torso_length <= float(config.get("depth_max_torso_ratio", 0.7))
        and (current.width / current.height) / (origin.width / origin.height)
        >= float(config.get("depth_min_aspect_gain", 1.35))
        and current.shoulder_y - origin.shoulder_y
        >= origin.scale * float(config.get("min_shoulder_descent_body", 0.2))
        and current.hip_y - origin.hip_y >= origin.scale * float(config.get("depth_min_hip_drop_body", 0.08))
        and abs(current.foot_y - origin.foot_y)
        <= origin.scale * float(config.get("depth_max_foot_shift_body", 0.2))
    )


class TemporalFallMonitor:
    """One independent sequence, geometry history and alert gate per tracking ID."""

    def __init__(self, config: dict, predictor: Predictor):
        self.config = config
        self.predictor = predictor
        self.length = int(config["sequence"]["length"])
        self.fps = float(config["sequence"]["fps"])
        self.tracks: dict[int, _Track] = {}
        self.last_timestamp: float | None = None
        self.statistics = {"samples": 0, "inferences": 0, "valid_inferences": 0,
                            "rejected_sequences": 0, "gaps": 0, "alerts": 0,
                            "fall_alerts": 0, "low_posture_alerts": 0, "geometry_samples": 0}
        self.scored_intervals: list[list[float]] = []
        self.monitoring_intervals: list[list[float]] = []
        self.alert_eligible_intervals: list[list[float]] = []
        self.geometry_monitoring_intervals: list[list[float]] = []
        self.geometry_alert_eligible_intervals: list[list[float]] = []

    def reset(self) -> None:
        self.tracks.clear()
        self.last_timestamp = None

    def _new_track(self, timestamp: float) -> _Track:
        return _Track(deque(maxlen=self.length), deque(maxlen=self.length), deque(),
                      AlertGate(self.config.get("alert", {}), self.predictor.threshold), timestamp)

    def update(self, timestamp: float, observations: list) -> list[FallDetection]:
        timestamp = float(timestamp)
        if not np.isfinite(timestamp):
            raise ValueError("timestamp must be finite")
        runtime = self.config.get("runtime", {})
        max_gap = float(runtime.get("max_gap_seconds", 0.25))
        if self.last_timestamp is not None:
            if timestamp <= self.last_timestamp:
                raise ValueError("timestamps must strictly increase; reset before another video")
            # No interpolation or duplicated poses to disguise insufficient FPS.
            if timestamp - self.last_timestamp > max_gap:
                self.tracks.clear()
                self.statistics["gaps"] += 1
        self.last_timestamp = timestamp
        self.statistics["samples"] += 1
        timeout = float(runtime.get("track_timeout_seconds", 1))
        for track_id in list(self.tracks):
            if timestamp - self.tracks[track_id].last_seen > timeout:
                del self.tracks[track_id]
        seen: set[int] = set()
        result: list[FallDetection] = []
        for observation in observations:
            track_id = int(observation.track_id)
            if track_id in seen:
                raise ValueError("duplicate tracking ID in one frame")
            seen.add(track_id)
            kp = np.asarray(observation.keypoints, dtype=np.float32)
            box = np.asarray(observation.bbox, dtype=np.float32)
            if kp.shape != (17, 3) or box.shape != (4,):
                raise ValueError("expected keypoints (17,3) and bbox (4,)")
            track = self.tracks.get(track_id)
            if track is None or timestamp - track.last_seen > max_gap:
                track = self.tracks[track_id] = self._new_track(timestamp)
            track.last_seen = timestamp
            track.poses.append(kp.copy())
            track.times.append(timestamp)
            track.samples += 1
            geometry_config = {**self.config.get("alert", {}),
                               "min_keypoint_conf": self.config.get("quality", {}).get("min_keypoint_conf", 0.3)}
            geometry = pose_geometry(kp, box, geometry_config)
            low, descended = False, False
            alert_config = self.config.get("alert", {})
            recent = float(alert_config.get("descent_history_seconds", 6.0))
            while track.geometry and timestamp - track.geometry[0][0] > recent:
                track.geometry.popleft()
            if geometry is not None:
                self.statistics["geometry_samples"] += 1
                track.geometry_samples += 1
                if track.geometry_since is None:
                    track.geometry_since = timestamp
                _merge_interval(self.geometry_monitoring_intervals, timestamp, timestamp + 1 / self.fps)
                if (track.geometry_samples >= int(alert_config.get("min_geometry_observations", 10))
                        and timestamp - track.geometry_since + 1e-8
                        >= float(alert_config.get("persistent_low_seconds", 2.0))):
                    _merge_interval(self.geometry_alert_eligible_intervals, timestamp, timestamp + 1 / self.fps)
                low = geometry.low
                minimum_descent = float(alert_config.get("min_descent_body", 0.35))
                # Keep a collapsed person's upright reference while they stay
                # low; the motion evidence itself still expires independently.
                if timestamp > track.descent_until and track.gate.low_since is None:
                    track.descent_origin = None
                origins = ([track.descent_origin] if track.descent_origin is not None else
                           [old for _, old in track.geometry if not old.low])
                low = low or any(depth_low_pose(geometry, origin, alert_config) for origin in origins)
                if track.descent_origin is not None and not low:
                    origin = track.descent_origin
                    recovery = origin.scale * float(alert_config.get("recovery_body", 0.15))
                    if (geometry.hip_y <= origin.hip_y + recovery
                            and geometry.shoulder_y <= origin.shoulder_y + recovery):
                        # Both torso anchors must recover. An upright torso
                        # while kneeling is not a return to standing.
                        track.descent_origin = None
                        track.descent_until = -float("inf")
                        track.geometry.clear()
                if track.descent_origin is None:
                    baselines = [old for _, old in track.geometry if not old.low and (
                        (geometry.hip_y - old.hip_y) / old.scale >= minimum_descent
                        or (low and (geometry.shoulder_y - old.shoulder_y) / old.scale
                            >= float(alert_config.get("min_shoulder_descent_body", 0.2)))
                    )]
                    if baselines:
                        track.descent_origin = max(baselines, key=lambda old: max(
                            geometry.hip_y - old.hip_y, geometry.shoulder_y - old.shoulder_y) / old.scale)
                        track.descent_until = timestamp + float(alert_config.get("descent_evidence_seconds", 6.0))
                # Record the temporal low result, so collapsed poses cannot
                # become upright references for a later movement.
                geometry.low = low
                track.geometry.append((timestamp, geometry))
            else:
                # Unreliable torso points cannot preserve a movement baseline.
                track.geometry.clear()
                track.descent_origin = None
                track.descent_until = -float("inf")
                track.geometry_since = None
                track.geometry_samples = 0
            descended = track.descent_origin is not None and timestamp <= track.descent_until
            probability = None
            stride = int(runtime.get("inference_stride", 3))
            if len(track.poses) == self.length and (track.samples - self.length) % stride == 0:
                expected = (self.length - 1) / self.fps
                if abs(track.times[-1] - track.times[0] - expected) <= max_gap:
                    probability = self.predictor.predict(np.stack(track.poses))
                    self.statistics["inferences"] += 1
                    if probability is not None and (not np.isfinite(probability) or not 0 <= probability <= 1):
                        probability = None
                if probability is None:
                    track.confidence = None
                    track.valid_since = None
                    track.gate.cancel_suspicion()
                    track.gate.valid_low_prediction = False
                    self.statistics["rejected_sequences"] += 1
                else:
                    track.confidence = float(probability)
                    self.statistics["valid_inferences"] += 1
                    start, end = max(0, timestamp - expected), timestamp + 1 / self.fps
                    _merge_interval(self.scored_intervals, start, end)
                    if track.valid_since is None:
                        track.valid_since = timestamp
            # Invalid geometry cancels even when the last classifier output was high.
            gate_result = track.gate.update(timestamp, probability, low, descended)
            if gate_result.alert:
                self.statistics["alerts"] += 1
                self.statistics["low_posture_alerts" if gate_result.needs_check else "fall_alerts"] += 1
            # Count observed monitoring time frame by frame. In particular, a
            # missing next frame cannot inherit exposure from an earlier score.
            if track.confidence is not None:
                _merge_interval(self.monitoring_intervals, timestamp, timestamp + 1 / self.fps)
                if track.valid_since is not None and timestamp + 1e-8 >= track.valid_since + confirmation_delay(self.config):
                    _merge_interval(self.alert_eligible_intervals, timestamp, timestamp + 1 / self.fps)
            message = (ALERT_MESSAGE if gate_result.confirmed else LOW_POSTURE_MESSAGE
                       if gate_result.needs_check else None)
            result.append(FallDetection(
                track_id, track.confidence, tuple(float(v) for v in box), kp,
                is_fall=gate_result.confirmed, alert=gate_result.alert, suspected=gate_result.suspected,
                low_pose=low, message=message, needs_check=gate_result.needs_check,
                reason=gate_result.reason, descended=descended,
                low_seconds=0.0 if track.gate.low_since is None else timestamp - track.gate.low_since))
        # An absent person contributes missing poses, never somebody else's skeleton.
        for track_id, track in self.tracks.items():
            if track_id not in seen:
                track.poses.append(np.zeros((17, 3), dtype=np.float32))
                track.times.append(timestamp)
                track.samples += 1
                track.confidence = None
                track.descent_until = -float("inf")
                track.descent_origin = None
                track.geometry.clear()
                track.geometry_since = None
                track.geometry_samples = 0
                track.valid_since = None
                track.gate.update(timestamp, None, False, False)
        return result
