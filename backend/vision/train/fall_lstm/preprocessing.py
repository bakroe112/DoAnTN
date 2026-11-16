"""Shared sequence normalization: one body origin and scale for all 30 frames."""
from __future__ import annotations

import numpy as np

PREPROCESSING_VERSION = "coco17-anchor-v1"


def _longest_run(mask: np.ndarray) -> int:
    longest = current = 0
    for missing in mask:
        current = current + 1 if missing else 0
        longest = max(longest, current)
    return longest


def normalize_sequence(raw: np.ndarray, quality: dict) -> np.ndarray | None:
    """Return [30,51], or None for inadequate data. Never turn gaps into Fall.

    The first reliable frame supplies hip origin and body extent. Coordinates
    remain relative to that fixed origin, so a downward movement is preserved.
    Short *internal* joint gaps are interpolated with confidence left at zero.
    Missing points without two neighbours remain (0,0,0) after normalization.
    """
    sequence = np.asarray(raw, dtype=np.float32)
    if sequence.shape != (30, 17, 3):
        raise ValueError(f"Expected (30,17,3), got {sequence.shape}")
    sequence = sequence.copy()
    finite = np.isfinite(sequence).all(axis=2)
    visible = finite & (sequence[:, :, 2] >= quality["min_keypoint_conf"])
    valid_frames = visible.sum(axis=1) >= quality["min_visible_joints"]
    if valid_frames.mean() < quality["min_valid_frame_ratio"]:
        return None
    if _longest_run(~valid_frames) > quality["max_missing_run"]:
        return None
    # A stable torso is required to choose an anatomical origin.
    anchors = np.flatnonzero(valid_frames & visible[:, 11] & visible[:, 12]
                             & (visible[:, 5] | visible[:, 6]))
    if not len(anchors):
        return None
    first = int(anchors[0])
    origin = sequence[first, [11, 12], :2].mean(axis=0)
    body_points = sequence[first, visible[first], :2]
    scale = float(np.ptp(body_points, axis=0).max())
    if not np.isfinite(scale) or scale < 1e-5:
        return None
    coords = np.zeros((30, 17, 2), dtype=np.float32)
    coords[visible] = (sequence[:, :, :2][visible] - origin) / scale
    for joint in range(17):
        good = np.flatnonzero(visible[:, joint])
        for left, right in zip(good[:-1], good[1:]):
            gap = right - left - 1
            if 0 < gap <= quality["max_missing_run"]:
                for index in range(left + 1, right):
                    weight = (index - left) / (right - left)
                    coords[index, joint] = (1 - weight) * coords[left, joint] + weight * coords[right, joint]
    confidence = np.where(visible, np.clip(sequence[:, :, 2], 0, 1), 0)
    features = np.concatenate((coords, confidence[:, :, None]), axis=2).reshape(30, 51)
    return features.astype(np.float32)
