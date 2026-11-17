from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from queue import Full
from threading import Event, Lock, Thread
import time
import uuid


def utcnow():
    return datetime.now(timezone.utc).isoformat()


class CameraWorker:
    def __init__(self, camera, rtsp_url, settings, executor: ThreadPoolExecutor, events):
        self.camera, self.rtsp_url, self.settings = camera, rtsp_url, settings
        self.executor, self.events = executor, events
        self.stop_event, self.lock = Event(), Lock()
        self.thread = Thread(target=self.run, name=f"capture-{camera['id']}", daemon=True)
        self.detector, self.future = None, None
        self.generation = None
        self.state = {"status": "connecting", "last_frame_at": None,
                      "detection_status": "starting", "detection_message": None}

    def update(self, **values):
        with self.lock:
            self.state.update(values)

    def snapshot(self):
        with self.lock:
            return dict(self.state)

    def start(self):
        self.thread.start()

    def stop(self):
        self.stop_event.set()
        self.thread.join(timeout=15)

    def run(self):
        from vision.app.stream.latest_camera_stream import LatestCameraStream
        delay = 1
        while not self.stop_event.is_set():
            stream = LatestCameraStream(source=self.rtsp_url)
            try:
                self.update(status="connecting")
                stream.open()
                epoch = uuid.uuid4().hex
                delay = 1
                last_frame = time.monotonic()
                while not self.stop_event.is_set():
                    frame = stream.read()
                    if frame is None:
                        if time.monotonic() - last_frame > 5:
                            self.update(status="offline")
                        self.stop_event.wait(.02)
                        continue
                    last_frame = time.monotonic()
                    self.update(status="online", last_frame_at=utcnow())
                    if self.future is None or self.future.done():
                        self.future = self.executor.submit(
                            self.infer, frame, stream.timestamp, (epoch, stream.generation), utcnow())
            except Exception:
                self.update(status="offline")
            finally:
                try:
                    stream.release()
                except Exception:
                    pass
            self.stop_event.wait(delay)
            delay = min(delay * 2, 15)

    def infer(self, frame, timestamp, generation, occurred_at):
        if self.stop_event.is_set() or self.snapshot()["detection_status"] == "unavailable":
            return
        try:
            if self.detector is None:
                if not Path(self.settings.checkpoint).is_file():
                    raise FileNotFoundError()
                from vision.app.detector.fall_detector import FallDetector
                self.detector = FallDetector(self.settings.checkpoint, self.settings.model_config)
            if self.generation != generation:
                self.detector.reset()
                self.generation = generation
            if time.monotonic() - timestamp > .25:
                self.update(detection_status="lagging", detection_message="Đang chờ tài nguyên xử lý")
                return
            results = self.detector.detect(frame, timestamp)
            if self.stop_event.is_set():
                return
            self.update(detection_status="running", detection_message=None)
            for result in results:
                if result.alert and (result.is_fall or result.needs_check):
                    self.events.put_nowait({
                        "id": str(uuid.uuid4()), "camera_id": self.camera["id"],
                        "group_id": self.camera["group_id"], "camera_name": self.camera["name"],
                        "event_type": "fall" if result.is_fall else "needs_check",
                        "occurred_at": occurred_at, "track_id": result.track_id,
                        "confidence": result.confidence,
                    })
        except Full:
            self.update(detection_status="unavailable", detection_message="Hàng đợi sự kiện đầy; hãy kiểm tra cơ sở dữ liệu")
        except Exception:
            self.update(detection_status="unavailable", detection_message="Nhận diện chưa sẵn sàng. Kiểm tra mô hình và dependencies ML.")
