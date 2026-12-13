"""Bounded, timestamped JPEG history shared by capture and inference threads."""
from collections import deque
from dataclasses import dataclass, field
from threading import Event, Lock

import cv2


FPS = 10
PRE_SECONDS, POST_SECONDS = 5, 10
MAX_CLIP_BYTES = 32 * 1024 * 1024


@dataclass
class VideoClip:
    event: dict
    timestamp: float
    generation: object
    frames: list = field(default_factory=list)
    persisted: Event = field(default_factory=Event)
    size: int = 0
    cancelled: bool = False

    def append(self, sample):
        if self.timestamp - PRE_SECONDS <= sample[0] <= self.timestamp + POST_SECONDS:
            self.frames.append(sample)
            self.size += len(sample[1])


class CameraVideoBuffer:
    def __init__(self, videos):
        self.videos = videos
        self.lock = Lock()
        self.frames, self.active = deque(), []
        self.generation, self.last_sample, self.size = None, None, 0

    def _finish(self):
        for clip in self.active:
            self.videos.submit(clip)
        self.active.clear()

    def reset(self):
        with self.lock:
            self._finish()
            self.frames.clear()
            self.size, self.last_sample, self.generation = 0, None, None

    def tick(self, now):
        with self.lock:
            if self.last_sample is not None and now - self.last_sample > 1:
                self._finish()
                self.frames.clear()
                self.size, self.last_sample = 0, None

    def latest_frame(self, now):
        with self.lock:
            if self.frames and now - self.frames[-1][0] <= 2:
                return self.frames[-1][1]
            return None

    def add(self, frame, timestamp, generation):
        # Sampling follows capture time, never the model's inference frequency.
        with self.lock:
            if generation != self.generation or (
                    self.last_sample is not None and timestamp - self.last_sample > 1):
                self._finish()
                self.frames.clear()
                self.size, self.last_sample, self.generation = 0, None, generation
            if self.last_sample is not None and timestamp - self.last_sample < 1 / FPS - .001:
                return
        height, width = frame.shape[:2]
        scale = min(1, 1280 / width, 720 / height)
        if scale < 1:
            frame = cv2.resize(frame, (max(2, int(width * scale)), max(2, int(height * scale))))
        ok, encoded = cv2.imencode(".jpg", frame, [cv2.IMWRITE_JPEG_QUALITY, 70])
        if not ok:
            return
        sample = (timestamp, encoded.tobytes())
        with self.lock:
            self.last_sample = timestamp
            self.frames.append(sample)
            self.size += len(sample[1])
            while self.frames and (timestamp - self.frames[0][0] > 20 or self.size > 16 * 1024 * 1024):
                self.size -= len(self.frames.popleft()[1])
            for clip in self.active[:]:
                clip.append(sample)
                if timestamp >= clip.timestamp + POST_SECONDS or clip.size >= MAX_CLIP_BYTES:
                    self.active.remove(clip)
                    self.videos.submit(clip)

    def begin(self, event, timestamp, generation):
        with self.lock:
            if generation != self.generation or not self.frames or len(self.active) >= 4:
                return False
            clip = VideoClip(dict(event), timestamp, generation)
            if not self.videos.reserve(clip):
                return False
            for sample in self.frames:
                clip.append(sample)
            if self.last_sample >= timestamp + POST_SECONDS or clip.size >= MAX_CLIP_BYTES:
                self.videos.submit(clip)
            else:
                self.active.append(clip)
            return True
