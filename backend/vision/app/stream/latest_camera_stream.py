"""Read a live camera continuously while inference consumes only the latest frame.

Only the capture thread may read/reopen/release VideoCapture. A stalled network
read therefore does not block the display loop or race with capture cleanup.
"""
from __future__ import annotations

from threading import Condition, Event, Thread
import time

import cv2

from .camera_stream import CameraStream


class LatestCameraStream:
    def __init__(self, source=0, width=640, height=480, fps=15,
                 reconnect_delay=1.0, read_timeout=0.02):
        self.camera = CameraStream(source=source, width=width, height=height, fps=fps)
        self.reconnect_delay = reconnect_delay
        self.read_timeout = read_timeout
        self._condition = Condition()
        self._stop = Event()
        self._reconnect = Event()
        self._thread = None
        self._latest = None
        self._sequence = 0
        self._consumed = 0
        self._epoch = 0
        self.timestamp = None
        self.generation = 0
        self.last_error = None

    def open(self):
        self.release()
        self.camera.open()
        self._stop.clear()
        self._reconnect.clear()
        self._latest = None
        self._sequence = self._consumed = 0
        self.timestamp = None
        self.last_error = None
        self._epoch += 1
        self._thread = Thread(target=self._capture, name="phone-rtsp", daemon=True)
        self._thread.start()

    def _invalidate(self, message):
        with self._condition:
            self._latest = None
            self.last_error = message
            self._condition.notify_all()

    def _capture(self):
        reconnecting = False
        try:
            while not self._stop.is_set():
                if self._reconnect.is_set():
                    self._reconnect.clear()
                    reconnecting = True
                    self._invalidate("Đang kết nối lại stream")
                if reconnecting:
                    if self._stop.wait(self.reconnect_delay):
                        break
                    try:
                        self.camera.open()
                    except (RuntimeError, OSError, cv2.error) as exc:
                        self._invalidate(str(exc))
                        continue
                    self._epoch += 1
                    reconnecting = False
                if self._stop.is_set():
                    break
                try:
                    frame = self.camera.read()
                except (RuntimeError, OSError, cv2.error) as exc:
                    frame = None
                    self._invalidate(str(exc))
                if frame is None:
                    self._invalidate("Không giải mã được frame; đang kết nối lại")
                    reconnecting = True
                    continue
                timestamp = time.monotonic()
                if self._reconnect.is_set():
                    continue
                with self._condition:
                    self._sequence += 1
                    self._latest = (self._sequence, timestamp, self._epoch, frame)
                    self.last_error = None
                    self._condition.notify_all()
        except Exception as exc:
            self._invalidate(f"Capture stopped: {exc}")
        finally:
            self.camera.release()
            self._stop.set()
            with self._condition:
                self._condition.notify_all()

    def read(self):
        with self._condition:
            self._condition.wait_for(
                lambda: self._stop.is_set() or (
                    self._latest is not None and self._latest[0] != self._consumed),
                timeout=self.read_timeout,
            )
            if self._stop.is_set() or self._latest is None or self._latest[0] == self._consumed:
                return None
            self._consumed, self.timestamp, self.generation, frame = self._latest
            return frame

    def reconnect(self):
        self._invalidate("Yêu cầu kết nối lại stream")
        self._reconnect.set()

    def release(self):
        self._stop.set()
        with self._condition:
            self._condition.notify_all()
        if self._thread is not None:
            # CameraStream bounds a network read/open by five seconds.
            self._thread.join(timeout=7)
            if self._thread.is_alive():
                raise RuntimeError("Capture thread did not stop within the stream timeout")
            self._thread = None
        else:
            self.camera.release()
