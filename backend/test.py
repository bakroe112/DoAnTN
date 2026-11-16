import cv2
from pathlib import Path
import time

from vision.app.stream.camera_stream import CameraStream
from vision.app.detector.fall_detector import FallDetector
from vision.train.fall_lstm.demo import draw_detections

# Giữ nguyên vòng lặp nhận hình từ ScreenStream trên điện thoại.

camera = CameraStream(
    source="rtsp://192.168.1.80:8554/screen",
    width=640,
    height=480,
    fps=30,
)

config_path = Path(__file__).resolve().parent / "vision/train/artifacts/automatic/config.json"
detect_count = 0  # Số cảnh báo đã xác nhận, không đếm lặp từng frame.
displayed_detections = []

try:
    camera.open()
    detector = FallDetector(config_path=config_path)
    print(f"[Model] YOLOv8s-Pose + LSTM | {detector.predictor.device} | ngưỡng {detector.predictor.threshold:.2f}")
    print("ScreenStream truyền màn hình: mở camera điện thoại để hình truyền về có toàn thân bạn.")
    print("Đứng trong hình khoảng 3 giây trước khi thử. Nhấn q để thoát.")
    print("Khung xanh: theo dõi; vàng: đang xác nhận / cần kiểm tra người nằm lâu; đỏ: có dấu hiệu ngã.")
    print("Có hạ người rồi nằm 2 giây: cảnh báo; thiếu diễn biến trước đó: kiểm tra sau 5 giây nằm.")
    print("Ngã dọc: xét vai, hông và độ co người; cần thấy chân. Luồng chậm dùng bằng chứng tư thế.")
    print("Khoảng nghỉ 10 giây chỉ hạn chế thông báo lặp, không giữ khung ở màu vàng.")
    last_failure_message = -float("inf")

    while True:
        frame = camera.read()

        if frame is None:
            detector.reset()
            displayed_detections = []
            now = time.monotonic()
            if now - last_failure_message >= 2:
                print("Không đọc được frame")
                last_failure_message = now
            if cv2.waitKey(1) & 0xFF == ord("q"):
                break
            time.sleep(0.01)
            continue

        previous_sample = detector.last_sample
        detections = detector.detect(frame, timestamp=time.monotonic())
        # Giữ overlay giữa hai mẫu 15 FPS; xóa khi mẫu mới không thấy người.
        if detector.last_sample != previous_sample:
            displayed_detections = detections
        for detection in detections:
            if detection.alert:
                detect_count += 1
                probability = "N/A" if detection.confidence is None else f"{detection.confidence:.2f}"
                print(f"[{detect_count}] ID {detection.track_id} | P(Fall)={probability} | {detection.reason} | {detection.message}",
                      flush=True)

        # Hiển thị kết quả
        annotated_frame = draw_detections(frame, displayed_detections)

        cv2.imshow("Fall Detection", annotated_frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

finally:
    camera.release()
    cv2.destroyAllWindows()
