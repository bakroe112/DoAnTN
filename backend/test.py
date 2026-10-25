import cv2
from ultralytics import YOLO

from vision.app.stream.camera_stream import CameraStream

# đã thử tăng confident lên 0.85 thay vì 0.7 vì 0.7 ngồi nó vẫn nhận 
# là fall nhưng lên 0.85 thì ko còn nhận cái  nào là fall lun

camera = CameraStream(
    source="rtsp://192.168.1.80:8554/screen",
    width=640,
    height=480,
    fps=15,
)

model = YOLO(
    "vision/train/runs/detect/model/yolov8s_fall_fire/weights/best.pt"
)

# Class names theo data.yaml:
# 0: 0_fire, 1: 2_fall
CLASS_NAMES = ['0_fire', '2_fall']
FALL_CLASS = 1  # "2_fall"

detect_count = 0  # số thứ tự detection

try:
    camera.open()

    while True:
        frame = camera.read()

        if frame is None:
            print("Không đọc được frame")
            continue

        results = model(
            frame,
            conf=0.8,
            verbose=False,
        )

        result = results[0]

        # In ra tất cả object được phát hiện
        for box in result.boxes:
            class_id = int(box.cls[0])
            confidence = float(box.conf[0])
            class_name = CLASS_NAMES[class_id]

            detect_count += 1
            print(f"[{detect_count}] {class_name} (id={class_id}) conf={confidence:.2f}")

            if class_id == FALL_CLASS:
                print(f"  >>> FALL DETECTED! <<<")

        # Hiển thị kết quả
        annotated_frame = result.plot()

        cv2.imshow("Fall Detection", annotated_frame)

        if cv2.waitKey(1) & 0xFF == ord("q"):
            break

finally:
    camera.release()
    cv2.destroyAllWindows()