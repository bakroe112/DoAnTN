import cv2
import numpy as np

class CameraStream:
    def __init__(
        self,
        source: int | str = 0,   # 0 = webcam, "rtsp://..." = IP cam
        width: int = 300,
        height: int = 100,
        fps: int = 15,
    ):
        self.source = source
        self.width  = width
        self.height = height
        self.fps    = fps
        self.cap    = None

    def open(self):
        self.cap = cv2.VideoCapture(self.source)
        self.cap.set(cv2.CAP_PROP_FRAME_WIDTH,  self.width)
        self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, self.height)
        self.cap.set(cv2.CAP_PROP_FPS,          self.fps)
        if not self.cap.isOpened():
            raise RuntimeError(f"Cannot open camera: {self.source}")
        print(f"[Stream] Camera opened success")

    def read(self) -> np.ndarray | None:
        if not self.cap:
            return None
        ret, frame = self.cap.read()
        return frame if ret else None

    def release(self):
        if self.cap:
            self.cap.release()

