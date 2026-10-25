"""
Bước 1: Thu thập keypoints từ ảnh/video và lưu thành dataset CSV.

Cách dùng:
  - Đặt video/ảnh vào thư mục data/fall/   (người đang ngã)
  - Đặt video/ảnh vào thư mục data/normal/ (người đứng/đi bình thường)
  - Chạy script này để sinh ra file keypoints_dataset.csv
"""

import cv2
import numpy as np
import csv
import os
from pathlib import Path
from ultralytics import YOLO

# ── Config ──────────────────────────────────────────────────────────────────
FALL_DIR   = Path("data/fall")     # video hoặc ảnh người ngã
NORMAL_DIR = Path("data/normal")   # video hoặc ảnh bình thường
OUTPUT_CSV = Path("keypoints_dataset.csv")
SUPPORTED  = {".jpg", ".jpeg", ".png", ".mp4", ".avi", ".mov"}

# YOLOv8-pose pretrained (tự download lần đầu ~6MB)
model = YOLO("yolov8n-pose.pt")

# ── Helpers ──────────────────────────────────────────────────────────────────
def extract_features(keypoints_xy: np.ndarray, bbox_xyxy: np.ndarray) -> list[float] | None:
    """
    Từ 17 keypoints (x,y) → tính ra vector features để train.
    
    17 keypoints COCO:
      0:nose 1:left_eye 2:right_eye 3:left_ear 4:right_ear
      5:left_shoulder 6:right_shoulder 7:left_elbow 8:right_elbow
      9:left_wrist 10:right_wrist 11:left_hip 12:right_hip
      13:left_knee 14:right_knee 15:left_ankle 16:right_ankle
    """
    if keypoints_xy.shape[0] < 17:
        return None

    kp = keypoints_xy  # shape (17, 2)

    # ── Feature 1: Tỉ lệ ngang/dọc bounding box ─────────────────────────────
    x1, y1, x2, y2 = bbox_xyxy
    bw = x2 - x1
    bh = y2 - y1
    if bh == 0:
        return None
    bbox_ratio = bw / bh  # > 1.0 thường là người đang nằm/ngã

    # ── Feature 2: Góc nghiêng đường nối 2 vai ──────────────────────────────
    ls, rs = kp[5], kp[6]  # left_shoulder, right_shoulder
    shoulder_angle = abs(np.degrees(np.arctan2(rs[1] - ls[1], rs[0] - ls[0])))

    # ── Feature 3: Góc nghiêng đường nối 2 hông ─────────────────────────────
    lh, rh = kp[11], kp[12]
    hip_angle = abs(np.degrees(np.arctan2(rh[1] - lh[1], rh[0] - lh[0])))

    # ── Feature 4: Vị trí tương đối của đầu so với hông (normalized) ─────────
    nose = kp[0]
    hip_center_y = (lh[1] + rh[1]) / 2
    if bh == 0:
        return None
    head_hip_ratio = (hip_center_y - nose[1]) / bh  # < 0 nếu đầu thấp hơn hông

    # ── Feature 5: Khoảng cách vai-hông so với chiều cao bbox ────────────────
    shoulder_center_y = (ls[1] + rs[1]) / 2
    torso_ratio = abs(shoulder_center_y - hip_center_y) / bh

    # ── Feature 6: Góc backbone (vai center → hông center) ──────────────────
    sc = np.array([(ls[0] + rs[0]) / 2, shoulder_center_y])
    hc = np.array([(lh[0] + rh[0]) / 2, hip_center_y])
    backbone_angle = abs(np.degrees(np.arctan2(hc[1] - sc[1], hc[0] - sc[0])))

    # ── Feature 7-8: Vị trí mắt cá chân so với hông (normalized) ────────────
    la, ra = kp[15], kp[16]
    ankle_hip_dist = abs(((la[1] + ra[1]) / 2) - hip_center_y) / bh

    # ── Feature 9: Raw keypoints (normalize theo bbox) ───────────────────────
    kp_norm = []
    for x, y in kp:
        kp_norm.append((x - x1) / (bw + 1e-6))
        kp_norm.append((y - y1) / (bh + 1e-6))

    features = [
        bbox_ratio,
        shoulder_angle,
        hip_angle,
        head_hip_ratio,
        torso_ratio,
        backbone_angle,
        ankle_hip_dist,
        *kp_norm,  # 34 normalized keypoint values
    ]
    return features


def process_source(source_path: Path, label: int, writer: csv.writer):
    """Xử lý 1 file ảnh hoặc video, extract features và ghi vào CSV."""
    ext = source_path.suffix.lower()

    if ext in {".jpg", ".jpeg", ".png"}:
        frames = [cv2.imread(str(source_path))]
    elif ext in {".mp4", ".avi", ".mov"}:
        cap = cv2.VideoCapture(str(source_path))
        frames = []
        frame_idx = 0
        while True:
            ret, frame = cap.read()
            if not ret:
                break
            # Lấy 1 frame mỗi 5 frame để tránh duplicate
            if frame_idx % 5 == 0:
                frames.append(frame)
            frame_idx += 1
        cap.release()
    else:
        return

    count = 0
    for frame in frames:
        if frame is None:
            continue
        results = model(frame, verbose=False)
        for r in results:
            if r.keypoints is None or len(r.keypoints.xy) == 0:
                continue
            for i, kp_xy in enumerate(r.keypoints.xy):
                kp_np = kp_xy.cpu().numpy()
                if r.boxes is None or i >= len(r.boxes.xyxy):
                    continue
                bbox = r.boxes.xyxy[i].cpu().numpy()
                features = extract_features(kp_np, bbox)
                if features is not None:
                    writer.writerow([label] + features)
                    count += 1

    print(f"  [{label}] {source_path.name}: {count} samples")


# ── Main ─────────────────────────────────────────────────────────────────────
def main():
    FALL_DIR.mkdir(parents=True, exist_ok=True)
    NORMAL_DIR.mkdir(parents=True, exist_ok=True)

    with open(OUTPUT_CSV, "w", newline="") as f:
        writer = csv.writer(f)

        # Header
        hand_features = ["bbox_ratio", "shoulder_angle", "hip_angle",
                         "head_hip_ratio", "torso_ratio", "backbone_angle",
                         "ankle_hip_dist"]
        kp_features = [f"kp{i}_{c}" for i in range(17) for c in ["x", "y"]]
        writer.writerow(["label"] + hand_features + kp_features)

        print("=== Xử lý ảnh/video FALL ===")
        for f in sorted(FALL_DIR.iterdir()):
            if f.suffix.lower() in SUPPORTED:
                process_source(f, label=1, writer=writer)

        print("\n=== Xử lý ảnh/video NORMAL ===")
        for f in sorted(NORMAL_DIR.iterdir()):
            if f.suffix.lower() in SUPPORTED:
                process_source(f, label=0, writer=writer)

    print(f"\n✓ Đã lưu dataset tại: {OUTPUT_CSV}")


if __name__ == "__main__":
    main()
