
import os

# Cấu hình trước khi mở VideoCapture.
# Có hiệu lực với backend FFmpeg của OpenCV.
os.environ["OPENCV_FFMPEG_CAPTURE_OPTIONS"] = "rtsp_transport;tcp"

import time
import cv2
import numpy as np


class CameraStream:
    def __init__(
        self,
        source: int | str = 0,
        width: int = 640,
        height: int = 480,
        fps: int = 15,
        max_failures: int = 10,
        reconnect_delay: float = 2.0,
    ):
        self.source = source
        self.width = width
        self.height = height
        self.fps = fps
        self.max_failures = max_failures
        self.reconnect_delay = reconnect_delay

        self.cap = None
        self.failures = 0

    def open(self):
        self.release()

        if isinstance(self.source, str):
            # Timeout tính bằng milliseconds.
            params = [
                cv2.CAP_PROP_OPEN_TIMEOUT_MSEC, 5000,
                cv2.CAP_PROP_READ_TIMEOUT_MSEC, 5000,
            ]

            self.cap = cv2.VideoCapture(
                self.source,
                cv2.CAP_FFMPEG,
                params,
            )
        else:
            self.cap = cv2.VideoCapture(self.source)

        if not self.cap.isOpened():
            self.release()
            raise RuntimeError(
                f"Cannot open camera: {self.source}"
            )

        self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, self.width)
        self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, self.height)
        self.cap.set(cv2.CAP_PROP_FPS, self.fps)

        self.failures = 0
        print(f"[Stream] Camera opened: {self.source}")

    def read(self) -> np.ndarray | None:
        if self.cap is None or not self.cap.isOpened():
            return None

        ret, frame = self.cap.read()

        if ret and frame is not None:
            self.failures = 0
            return frame

        self.failures += 1

        if self.failures >= self.max_failures:
            print("[Stream] Too many read failures. Reconnecting...")

            self.release()
            time.sleep(self.reconnect_delay)

            try:
                self.open()
            except (RuntimeError, cv2.error) as exc:
                print(f"[Stream] Reconnect failed: {exc}")

        return None

    def release(self):
        if self.cap is not None:
            self.cap.release()
            self.cap = None
