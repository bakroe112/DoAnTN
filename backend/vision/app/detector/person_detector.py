from dataclasses import dataclass
import numpy as np
from ultralytics import YOLO

@dataclass
class PersonBox:
    x1: float
    y1: float
    x2: float
    y2: float
    confidence: float

    @property
    def width(self):  return self.x2 - self.x1
    @property
    def height(self): return self.y2 - self.y1
    @property
    def area(self):   return self.width * self.height

class PersonDetector:
    def __init__(self, model_path: str = "yolov8n.pt", min_conf: float = 0.5):
        # auto-download từ ultralytics nếu chưa có
        self.model    = YOLO(model_path)
        self.min_conf = min_conf

    def detect(self, frame: np.ndarray) -> list[PersonBox]:
        results = self.model(
            frame,
            classes=[0],           # class 0 = person
            conf=self.min_conf,
            verbose=False,
        )
        boxes = []
        for r in results:
            for box in r.boxes:
                x1, y1, x2, y2 = box.xyxy[0].tolist()
                boxes.append(PersonBox(x1, y1, x2, y2, float(box.conf[0])))
        return boxes