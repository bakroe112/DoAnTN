"""Chuẩn hóa giống nhau khi train và xem camera: 5 mẫu x 51 giá trị."""
import numpy as np

PREPROCESSING_VERSION = "coco17-framebox-v4"


def flip_windows(features, rng, probability):
    """Lật trái/phải cả chuỗi khi train; giữ nguyên nhãn và thứ tự thời gian."""
    poses = features.copy().reshape(-1, features.shape[1], 17, 3)
    selected = rng.random(len(poses)) < probability
    # Khi lật ảnh, khớp tay/chân trái và phải cũng phải đổi chỗ.
    swap = [0, 2, 1, 4, 3, 6, 5, 8, 7, 10, 9, 12, 11, 14, 13, 16, 15]
    mirrored = poses[selected][:, :, swap].copy()
    mirrored[:, :, :, 0] *= -1
    poses[selected] = mirrored
    return poses.reshape(features.shape)


def normalize_sequence(raw, quality, boxes):
    """Đưa người về cùng gốc tọa độ và kích thước, rồi trải 17 x 3 thành 51 số."""
    poses = np.asarray(raw, dtype=np.float32)
    boxes = np.asarray(boxes, dtype=np.float32)
    if poses.ndim != 3 or poses.shape[1:] != (17, 3) or boxes.shape != (len(poses), 4):
        raise ValueError("Khớp và khung người phải có cùng số mẫu.")
    visible = np.isfinite(poses).all(axis=2) & (poses[:, :, 2] >= quality["min_keypoint_conf"])
    valid_box = np.isfinite(boxes).all(axis=1) & (boxes[:, 2] > boxes[:, 0]) & (boxes[:, 3] > boxes[:, 1])
    valid = (visible.sum(axis=1) >= quality["min_visible_joints"]) & valid_box
    # Camera chỉ dự đoán khi đang thấy người; không học "mất khớp = ngã".
    if not valid[0] or not valid[-1]:
        return None
    if valid.mean() < quality["min_valid_frame_ratio"]:
        return None
    missing_run = 0
    for good in valid:
        missing_run = 0 if good else missing_run + 1
        if missing_run > quality["max_missing_run"]:
            return None
    # Mỗi khung có cùng đơn vị cơ thể: đi gần camera không làm khớp phóng to giả.
    origin = (boxes[:, :2] + boxes[:, 2:]) / 2
    scale = np.maximum(np.max(boxes[:, 2:] - boxes[:, :2], axis=1), 1)
    visible &= valid_box[:, None]
    result = np.zeros_like(poses)
    coordinates = (poses[:, :, :2] - origin[:, None, :]) / scale[:, None, None]
    result[:, :, :2][visible] = coordinates[visible]
    result[:, :, 2][visible] = np.clip(poses[:, :, 2][visible], 0, 1)
    return result.reshape(len(poses), 51)


def pose_windows(cache, cfg):
    """Cắt thành các đoạn 5 mẫu của cùng một người, bỏ đoạn thiếu quá nhiều khớp."""
    times = np.asarray(cache["sampled_times"], dtype=float)
    observed = np.asarray(cache["times"], dtype=float)
    ids = np.asarray(cache["track_ids"])
    poses = np.asarray(cache["keypoints"], dtype=np.float32)
    boxes = np.asarray(cache["boxes"], dtype=np.float32)
    if (times.ndim != 1 or observed.ndim != 1 or ids.shape != observed.shape
            or poses.shape != (len(ids), 17, 3) or not np.isfinite(times).all()
            or not np.isfinite(observed).all() or not np.issubdtype(ids.dtype, np.integer)
            or (ids < 0).any()):
        raise ValueError("Invalid pose cache arrays")
    fps, length, stride = cfg["sequence"]["fps"], cfg["sequence"]["length"], cfg["sequence"]["stride"]
    if len(times) < length:
        return [], [], [], "shorter_than_window"
    if not np.allclose(np.diff(times), 1 / fps, atol=.001):
        raise ValueError("Nonuniform pose sample times")
    xs, tracks, starts = [], [], []
    for track in np.unique(ids):
        selected = ids == track
        positions = np.rint((observed[selected] - times[0]) * fps).astype(int)
        if ((positions < 0).any() or (positions >= len(times)).any()
                or len(np.unique(positions)) != len(positions)
                or not np.allclose(times[positions], observed[selected], atol=.001)):
            raise ValueError("Invalid or duplicate tracked timestamps")
        raw = np.zeros((len(times), 17, 3), dtype=np.float32)
        raw[positions] = poses[selected]
        raw_boxes = np.zeros((len(times), 4), dtype=np.float32)
        raw_boxes[positions] = boxes[selected]
        candidates = sorted(set(range(0, len(times) - length + 1, stride)) | {len(times) - length})
        for start in candidates:
            features = normalize_sequence(raw[start:start + length], cfg["quality"], raw_boxes[start:start + length])
            if features is not None:
                xs.append(features)
                tracks.append(int(track))
                starts.append(float(times[start]))
    return xs, tracks, starts, None if xs else "no_usable_tracked_window"
