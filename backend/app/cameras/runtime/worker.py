from concurrent.futures import ThreadPoolExecutor
from collections import deque
from datetime import datetime, timezone
from pathlib import Path
from queue import Full
from threading import Event, Lock, Thread
import time
import uuid
import logging

from ..video.video_buffer import CameraVideoBuffer
from .diagnostics import detection_payload

logger = logging.getLogger(__name__)


def utcnow():
    return datetime.now(timezone.utc).isoformat()


class CameraWorker:
    def __init__(self, camera, rtsp_url, settings, executor: ThreadPoolExecutor, events, videos=None):
        self.camera, self.rtsp_url, self.settings = camera, rtsp_url, settings
        self.executor, self.events = executor, events
        self.videos = videos
        self.video_buffer = CameraVideoBuffer(videos) if videos else None
        self.stop_event, self.lock = Event(), Lock()
        self.thread = Thread(target=self.run, name=f"capture-{camera['id']}", daemon=True)
        self.detector, self.future = None, None
        self.generation = None
        self.diagnostics, self.diagnostics_at = None, None
        self.sample_times = deque(maxlen=30)
        self.retry_at, self.failures = 0.0, 0
        self.state = {"status": "connecting", "last_frame_at": None,
                      "detection_status": "starting", "detection_message": None}

    def update(self, **values):
        with self.lock:
            self.state.update(values)

    def snapshot(self):
        with self.lock:
            return dict(self.state)

    def detection_snapshot(self):
        with self.lock:
            return {**(self.diagnostics or {"tracks": []}),
                    "status": self.state["detection_status"],
                    "message": self.state["detection_message"],
                    "age_seconds": None if self.diagnostics_at is None else
                    round(max(0, time.monotonic() - self.diagnostics_at), 2)}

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
                        if self.video_buffer:
                            self.video_buffer.tick(time.monotonic())
                        if time.monotonic() - last_frame > 5:
                            self.update(status="offline")
                        self.stop_event.wait(.02)
                        continue
                    last_frame = time.monotonic()
                    self.update(status="online", last_frame_at=utcnow())
                    generation = (epoch, stream.generation)
                    if self.video_buffer:
                        try:
                            self.video_buffer.add(frame, stream.timestamp, generation)
                        except Exception as error:
                            logger.warning("Camera video buffering failed (%s)", type(error).__name__)
                    if self.future is None or self.future.done():
                        self.future = self.executor.submit(
                            self.infer, frame, stream.timestamp, generation, utcnow())
            except Exception:
                self.update(status="offline")
            finally:
                if self.video_buffer:
                    self.video_buffer.reset()
                try:
                    stream.release()
                except Exception:
                    pass
            self.stop_event.wait(delay)
            delay = min(delay * 2, 15)

    def infer(self, frame, timestamp, generation, occurred_at):
        if self.stop_event.is_set() or time.monotonic() < self.retry_at:
            return
        try:
            if self.detector is None:
                if not Path(self.settings.checkpoint).is_file():
                    raise FileNotFoundError()
                from vision.app.detector.fall_detector import FallDetector
                self.detector = FallDetector(self.settings.checkpoint, self.settings.model_config)
                logger.info("Camera model ready: version=%s threshold=%.2f sequence=%s",
                            self.detector.predictor.checkpoint["format_version"],
                            self.detector.predictor.threshold, self.detector.config["sequence"])
            if self.generation != generation:
                self.detector.reset()
                self.generation = generation
                self.sample_times.clear()
                with self.lock:
                    self.diagnostics, self.diagnostics_at = None, None
            if time.monotonic() - timestamp > .25:
                self.update(detection_status="lagging", detection_message="Đang chờ tài nguyên xử lý")
                return
            previous_sample = self.detector.last_sample
            started = time.monotonic()
            results = self.detector.detect(frame, timestamp)
            if self.stop_event.is_set():
                return
            self.update(detection_status="running", detection_message=None)
            if self.detector.last_sample != previous_sample:
                self.sample_times.append(timestamp)
                elapsed = self.sample_times[-1] - self.sample_times[0]
                fps = (len(self.sample_times) - 1) / elapsed if elapsed > 0 else 0
                payload = detection_payload(results, frame, self.detector, occurred_at,
                                            (time.monotonic() - started) * 1000, fps)
                with self.lock:
                    self.diagnostics, self.diagnostics_at = payload, timestamp
            for result in results:
                if result.alert and result.is_fall:
                    event = {
                        "id": str(uuid.uuid4()), "camera_id": self.camera["id"],
                        "group_id": self.camera["group_id"], "camera_name": self.camera["name"],
                        "event_type": "fall",
                        "occurred_at": occurred_at, "track_id": result.track_id,
                        "confidence": result.event_confidence,
                        "video_status": "failed",
                    }
                    if self.video_buffer:
                        try:
                            if self.video_buffer.begin(event, timestamp, generation):
                                event["video_status"] = "pending"
                        except Exception as error:
                            logger.warning("Camera video could not start (%s)", type(error).__name__)
                    try:
                        self.events.put_nowait(event)
                    except Full:
                        if self.videos:
                            self.videos.discard(event["id"])
                        raise
            self.failures = 0
        except Full:
            self.update(detection_status="unavailable", detection_message="Hàng đợi sự kiện đầy; hãy kiểm tra cơ sở dữ liệu")
            self.retry_at = time.monotonic() + 5
        except Exception as error:
            self.failures += 1
            delay = min(30, 2 ** min(self.failures, 5))
            self.retry_at = time.monotonic() + delay
            self.detector = None
            self.sample_times.clear()
            if isinstance(error, FileNotFoundError):
                message = "Thiếu tệp mô hình nhận diện"
            elif isinstance(error, ImportError):
                message = "Thiếu thư viện nhận diện ML"
            else:
                message = f"Lỗi nhận diện ({type(error).__name__})"
            self.update(detection_status="unavailable",
                        detection_message=f"{message}. Tự thử lại sau {delay} giây.")
