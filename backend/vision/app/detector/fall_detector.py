"""
Bước 3: FallDetector — tích hợp vào pipeline camera.

Pipeline:
  frame → YOLOv8n-pose → keypoints → extract_features → MLP → fall/normal
"""

import pickle
import numpy as np
from pathlib import Path
from dataclasses import dataclass
from ultralytics import YOLO

# Import hàm extract_features từ collect_keypoints (tái sử dụng logic)
import sys
sys.path.append(str(Path(__file__).parent.parent.parent / "train"))
from collect_keypoints import extract_features


@dataclass
class FallResult:
    is_fall: bool
    confidence: float   # xác suất fall (0.0 – 1.0)
    bbox: tuple         # (x1, y1, x2, y2)
    keypoints: np.ndarray | None = None


class FallDetector:
    def __init__(
        self,
        classifier_path: str = "train/model/classifier/fall_classifier.pkl",
        scaler_path: str     = "train/model/classifier/scaler.pkl",
        pose_model: str      = "yolov8n-pose.pt",
        fall_threshold: float = 0.5,   # ngưỡng xác suất để kết luận ngã
    ):
        # Load YOLOv8-pose (pretrained, extract keypoints)
        self.pose_model = YOLO(pose_model)

        # Load MLP classifier (tự train)
        with open(classifier_path, "rb") as f:
            self.classifier = pickle.load(f)
        with open(scaler_path, "rb") as f:
            self.scaler = pickle.load(f)

        self.threshold = fall_threshold
        print("[FallDetector] Loaded successfully.")

    def detect(self, frame: np.ndarray) -> list[FallResult]:
        """
        Nhận 1 frame (numpy array BGR), trả về list FallResult cho mỗi người.
        """
        results = self.pose_model(frame, verbose=False)
        fall_results = []

        for r in results:
            if r.keypoints is None or r.boxes is None:
                continue

            for i, kp_xy in enumerate(r.keypoints.xy):
                if i >= len(r.boxes.xyxy):
                    continue

                kp_np   = kp_xy.cpu().numpy()        # (17, 2)
                bbox_np = r.boxes.xyxy[i].cpu().numpy()  # (4,)

                features = extract_features(kp_np, bbox_np)
                if features is None:
                    continue

                # Normalize + predict
                X = np.array(features, dtype=np.float32).reshape(1, -1)
                X = np.nan_to_num(X, nan=0.0)
                X_scaled = self.scaler.transform(X)

                proba   = self.classifier.predict_proba(X_scaled)[0]
                # proba[0] = P(normal), proba[1] = P(fall)
                fall_conf = float(proba[1])
                is_fall   = fall_conf >= self.threshold

                x1, y1, x2, y2 = bbox_np.tolist()
                fall_results.append(FallResult(
                    is_fall    = is_fall,
                    confidence = fall_conf,
                    bbox       = (x1, y1, x2, y2),
                    keypoints  = kp_np,
                ))

        return fall_results


# ── Quick test (chạy trực tiếp) ──────────────────────────────────────────────
if __name__ == "__main__":
    import cv2

    detector = FallDetector()
    cap = cv2.VideoCapture(0)

    while True:
        ret, frame = cap.read()
        if not ret:
            break

        detections = detector.detect(frame)

        for det in detections:
            x1, y1, x2, y2 = map(int, det.bbox)
            color = (0, 0, 255) if det.is_fall else (0, 255, 0)
            label = f"FALL {det.confidence:.0%}" if det.is_fall else f"Normal {1-det.confidence:.0%}"

            cv2.rectangle(frame, (x1, y1), (x2, y2), color, 2)
            cv2.putText(frame, label, (x1, y1 - 8),
                        cv2.FONT_HERSHEY_SIMPLEX, 0.6, color, 2)

            # Vẽ keypoints
            if det.keypoints is not None:
                for kx, ky in det.keypoints:
                    if kx > 0 and ky > 0:
                        cv2.circle(frame, (int(kx), int(ky)), 3, (255, 255, 0), -1)

        cv2.imshow("Fall Detection", frame)
        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

    cap.release()
    cv2.destroyAllWindows()
