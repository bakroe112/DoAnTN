"""Detect a fast fall or a descent followed by a sustained low posture."""
from collections import deque
from dataclasses import dataclass, field
import math

import numpy as np

from .runtime import ALERT_MESSAGE, FallDetection

UPRIGHT_ANGLE_DEGREES = 35.0
FALL_ANGLE_DEGREES = 60.0
HOLD_ANGLE_DEGREES = 50.0
DROP_WINDOW_SECONDS = 3.0
FAST_DROP_WINDOW_SECONDS = 1.0
MIN_HIP_DROP_RATIO = 0.18
FAST_HIP_DROP_RATIO = 0.25
FAST_TILT_CHANGE_DEGREES = 25.0
CONFIRM_SECONDS = 0.4
LOW_BOX_CONFIRM_SECONDS = 0.8
MIN_LYING_BOX_ASPECT = 1.15
MAX_LYING_BOX_HEIGHT_RATIO = 0.65
RECOVER_SECONDS = 1.0
TORSO_JOINTS = [5, 6, 11, 12]  # COCO shoulders and hips
TIME_EPSILON = 1e-8


@dataclass
class UprightSample:
    timestamp: float
    hip_y: float
    box_center_y: float
    height: float


@dataclass
class RuleTrack:
    last_seen: float
    upright_samples: deque[UprightSample] = field(default_factory=deque)
    last_pose_at: float | None = None
    last_angle: float | None = None
    suspected: bool = False
    last_support_at: float | None = None
    last_posture_at: float | None = None
    low_box_reference: UprightSample | None = None
    confirmation_seconds: float = 0.0
    recovery_since: float | None = None
    confirmed: bool = False
    last_alert: float = -math.inf

    def interrupt(self):
        self.upright_samples.clear()
        self.last_pose_at = self.last_angle = None
        self.pause()
        self.clear_suspicion()

    def pause(self):
        self.last_support_at = self.recovery_since = None

    def clear_suspicion(self):
        self.suspected = False
        self.last_support_at = self.last_posture_at = None
        self.low_box_reference = None
        self.confirmation_seconds = 0.0


def _torso_features(keypoints, min_conf):
    torso = keypoints[TORSO_JOINTS]
    visible = np.isfinite(torso).all(axis=1) & (torso[:, 2] >= min_conf)
    visible_sides = visible[:2] & visible[2:]
    if not visible_sides.any():
        return None
    shoulders = torso[:2][visible_sides, :2]
    hips = torso[2:][visible_sides, :2]
    dx, dy = (shoulders - hips).mean(axis=0)
    if math.hypot(dx, dy) < 1:
        return None
    hip_y = torso[2:][visible[2:], 1].mean()
    return float(hip_y), math.degrees(math.atan2(abs(dx), -dy))


class RuleFallMonitor:
    """Measure and confirm one fall at a time for each tracking ID."""

    def __init__(self, config):
        self.min_conf = config["quality"]["min_keypoint_conf"]
        self.max_gap = config["runtime"]["max_gap_seconds"]
        self.timeout = config["runtime"]["track_timeout_seconds"]
        self.cooldown = config["alert"]["cooldown_seconds"]
        self.tracks: dict[int, RuleTrack] = {}
        self.statistics = dict.fromkeys(("samples", "valid_poses", "alerts"), 0)

    def reset(self):
        self.tracks.clear()

    def update(self, timestamp, observations):
        self.statistics["samples"] += 1
        self.tracks = {identity: track for identity, track in self.tracks.items()
                       if timestamp - track.last_seen <= self.timeout}
        seen = set()
        results = []
        for observation in observations:
            identity = observation.track_id
            seen.add(identity)
            if identity not in self.tracks:
                self.tracks[identity] = RuleTrack(timestamp)
            track = self.tracks[identity]
            if timestamp - track.last_seen > self.max_gap + TIME_EPSILON:
                track.interrupt()
            if track.last_posture_at is not None and timestamp - track.last_posture_at > self.max_gap + TIME_EPSILON:
                track.clear_suspicion()
            track.last_seen = timestamp
            keypoints, box = observation.keypoints, observation.bbox
            result = FallDetection(identity, tuple(map(float, box)), keypoints)
            torso = _torso_features(keypoints, self.min_conf)
            self._update_track(track, timestamp, torso, box, result)
            if torso is not None:
                self.statistics["valid_poses"] += 1
                track.last_pose_at = timestamp
                track.last_angle = torso[1]
            result.is_fall = track.confirmed
            if track.confirmed:
                result.message = ALERT_MESSAGE
                if not result.alert:
                    result.reason = "rules_confirmed"
            self.statistics["alerts"] += int(result.alert)
            results.append(result)
        for identity in self.tracks.keys() - seen:
            self.tracks[identity].pause()
        return results

    def _update_track(self, track, timestamp, torso, box, result):
        hip_y, angle = torso if torso is not None else (None, None)
        result.torso_angle_degrees = angle
        upright = angle is not None and angle <= UPRIGHT_ANGLE_DEGREES
        if track.confirmed:
            if not upright:
                track.recovery_since = None
                return
            if track.recovery_since is None:
                track.recovery_since = timestamp
            if timestamp - track.recovery_since + TIME_EPSILON < RECOVER_SECONDS:
                return
            track.confirmed = False
            track.interrupt()

        samples = track.upright_samples
        while samples and timestamp - samples[0].timestamp > DROP_WINDOW_SECONDS + TIME_EPSILON:
            samples.popleft()

        width, height = box[2:] - box[:2]
        center_y = float((box[1] + box[3]) / 2)
        valid_box = np.isfinite(box).all() and width >= 1 and height >= 1
        references = (track.low_box_reference, *samples) if track.low_box_reference is not None else samples
        track.low_box_reference = None
        if valid_box and width / height >= MIN_LYING_BOX_ASPECT:
            track.low_box_reference = next(
                (sample for sample in references
                 if height / sample.height <= MAX_LYING_BOX_HEIGHT_RATIO
                 and (center_y - sample.box_center_y) / sample.height >= MIN_HIP_DROP_RATIO),
                None,
            )
        low_box = track.low_box_reference is not None
        if upright and valid_box and not low_box:
            samples.append(UprightSample(timestamp, hip_y, center_y, float(height)))
        drop = None
        if hip_y is not None:
            drop = max(((hip_y - sample.hip_y) / sample.height for sample in samples), default=None)
        result.hip_drop_ratio = drop
        tilted = angle is not None and angle >= HOLD_ANGLE_DEGREES
        starts_tilt = tilted and angle >= FALL_ANGLE_DEGREES and drop is not None and drop >= MIN_HIP_DROP_RATIO
        if not low_box and not tilted:
            if angle is None:
                track.pause()
                result.reason = "insufficient_pose"
            else:
                track.clear_suspicion()
            return
        if not (track.suspected or starts_tilt or low_box):
            return
        track.suspected = True
        if track.last_support_at is not None:
            track.confirmation_seconds += timestamp - track.last_support_at
        track.last_support_at = track.last_posture_at = timestamp
        result.confirmation_seconds = track.confirmation_seconds
        fast_fall = (starts_tilt and track.last_pose_at is not None
                     and timestamp - track.last_pose_at <= self.max_gap + TIME_EPSILON
                     and angle - track.last_angle >= FAST_TILT_CHANGE_DEGREES
                     and any(timestamp - sample.timestamp <= FAST_DROP_WINDOW_SECONDS + TIME_EPSILON
                             and (hip_y - sample.hip_y) / sample.height >= FAST_HIP_DROP_RATIO
                             for sample in samples))
        required_seconds = CONFIRM_SECONDS if tilted else LOW_BOX_CONFIRM_SECONDS
        if not fast_fall and track.confirmation_seconds + TIME_EPSILON < required_seconds:
            result.suspected = True
            result.reason = "checking_fall_posture" if tilted else "checking_low_box"
            return
        track.confirmed = True
        track.interrupt()
        if timestamp - track.last_alert >= self.cooldown:
            track.last_alert = timestamp
            result.alert = True
            if fast_fall:
                result.reason = "rules_fast_fall"
            else:
                result.reason = "rules_sustained_fall" if tilted else "rules_low_box"
