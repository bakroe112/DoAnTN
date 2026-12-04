import asyncio
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
import logging
from pathlib import Path
from queue import Empty, Queue
from tempfile import TemporaryDirectory
from threading import Lock
import shutil
import time

from .video_encoding import encode_clip
from .video_store import video_path


logger = logging.getLogger(__name__)
RUNTIME = Path(__file__).resolve().parents[3] / ".camera-runtime" / "videos"


def clean_temporary(runtime=RUNTIME, cutoff=None):
    root = Path(runtime).resolve()
    cutoff = time.time() - 600 if cutoff is None else cutoff
    for child in root.glob("clip-*"):
        if child.is_dir() and not child.is_symlink() and child.resolve().parent == root:
            if child.stat().st_mtime < cutoff:
                shutil.rmtree(child)


class CameraVideoService:
    def __init__(self, store):
        self.store = store
        self.jobs = Queue(maxsize=8)
        self.lock, self.tickets = Lock(), {}
        self.executor = ThreadPoolExecutor(max_workers=2, thread_name_prefix="camera-video")
        self.tasks = []
        self.started_at = datetime.now(timezone.utc).isoformat()

    def reserve(self, clip):
        with self.lock:
            if len(self.tickets) >= 8:
                return False
            self.tickets[clip.event["id"]] = clip
            return True

    def persisted(self, event_id):
        with self.lock:
            if event_id in self.tickets:
                self.tickets[event_id].persisted.set()

    def submit(self, clip):
        # A reservation covers collecting, queued and encoding clips together.
        self.jobs.put_nowait(clip)

    def discard(self, event_id):
        with self.lock:
            if event_id in self.tickets:
                clip = self.tickets[event_id]
                clip.cancelled = True
                clip.persisted.set()

    def start(self):
        self.tasks = [asyncio.create_task(self.consume()) for _ in range(2)]
        self.tasks.append(asyncio.create_task(self.maintain()))

    async def close(self):
        deadline = asyncio.get_running_loop().time() + 30
        while self.jobs.unfinished_tasks and asyncio.get_running_loop().time() < deadline:
            await asyncio.sleep(.1)
        for task in self.tasks:
            task.cancel()
        await asyncio.gather(*self.tasks, return_exceptions=True)
        await asyncio.to_thread(self.executor.shutdown, wait=True, cancel_futures=True)

    async def consume(self):
        while True:
            try:
                clip = self.jobs.get_nowait()
            except Empty:
                await asyncio.sleep(.1)
                continue
            try:
                # The database writer runs independently and may be retrying an outage.
                while not clip.persisted.is_set():
                    await asyncio.sleep(.1)
                if not clip.cancelled:
                    await self.process(clip)
            finally:
                with self.lock:
                    self.tickets.pop(clip.event["id"], None)
                self.jobs.task_done()

    async def process(self, clip):
        try:
            RUNTIME.mkdir(parents=True, exist_ok=True)
            with TemporaryDirectory(prefix="clip-", dir=RUNTIME) as temporary:
                future = asyncio.get_running_loop().run_in_executor(self.executor, encode_clip, clip, temporary)
                try:
                    output, started, ended = await asyncio.shield(future)
                except asyncio.CancelledError:
                    # FFmpeg must exit before TemporaryDirectory can remove its files on Windows.
                    await asyncio.gather(future, return_exceptions=True)
                    raise
                for attempt in range(3):
                    try:
                        await self.store.upload(clip.event, output)
                        if not await self.store.finish(clip.event["id"], "ready", started, ended):
                            await self.store.remove(video_path(clip.event))
                        return
                    except Exception:
                        if attempt == 2:
                            raise
                        await asyncio.sleep(2 ** attempt)
        except asyncio.CancelledError:
            raise
        except Exception as error:
            logger.warning("Could not save camera video %s (%s)", clip.event["id"], type(error).__name__)
            try:
                await self.store.finish(clip.event["id"], "failed")
            except Exception:
                # Hourly recovery also clears interrupted or abandoned pending states.
                pass

    async def maintain(self):
        recovered = False
        while True:
            try:
                before = self.started_at if not recovered else (
                    datetime.now(timezone.utc) - timedelta(minutes=10)).isoformat()
                await self.store.recover(before)
                recovered = True
                await asyncio.to_thread(clean_temporary)
                await self.store.cleanup()
            except Exception as error:
                logger.warning("Camera video maintenance unavailable (%s)", type(error).__name__)
                await asyncio.sleep(30)
                continue
            await asyncio.sleep(3600)
