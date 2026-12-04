import asyncio
from concurrent.futures import ThreadPoolExecutor
from queue import Empty, Queue

from fastapi import HTTPException

from ..stream.sources import source_cipher
from ..video.video_service import CameraVideoService
from .worker import CameraWorker


class CameraManager:
    def __init__(self, store, bridge):
        self.store, self.bridge = store, bridge
        self.workers, self.streams, self.revisions, self.errors = {}, {}, {}, {}
        self.events = Queue(maxsize=1000)
        self.executor = ThreadPoolExecutor(max_workers=store.settings.inference_workers)
        self.videos = CameraVideoService(store.videos)
        self.lock = asyncio.Lock()
        self.tasks = []
        self.healthy = False

    def start(self):
        if self.store.settings.configured:
            self.videos.start()
            self.tasks = [asyncio.create_task(self.watch()), asyncio.create_task(self.write_events())]

    async def close(self):
        if self.tasks:
            self.tasks[0].cancel()
            await asyncio.gather(self.tasks[0], return_exceptions=True)
        await asyncio.gather(*(asyncio.to_thread(worker.stop) for worker in self.workers.values()))
        await asyncio.to_thread(self.executor.shutdown, wait=True, cancel_futures=True)
        await self.videos.close()
        for task in self.tasks:
            task.cancel()
        await asyncio.gather(*self.tasks, return_exceptions=True)
        for camera_id in list(self.streams):
            await self.remove_streams(camera_id)

    async def remove_streams(self, camera_id):
        for suffix in ("", "_h264"):
            try:
                await self.bridge.remove(f"camera_{camera_id}{suffix}")
            except Exception:
                pass
        self.streams.pop(camera_id, None)

    async def reconcile(self):
        async with self.lock:
            rows = await self.store.rpc("camera_runtime_configs", {}, service=True)
            available = (await self.bridge.call("GET", "/api/streams")).json()
            wanted = {row["id"]: row for row in rows}
            for camera_id in list(self.workers):
                if (camera_id not in wanted or self.revisions.get(camera_id) != wanted[camera_id]["updated_at"]
                        or f"camera_{camera_id}" not in available):
                    worker = self.workers.pop(camera_id)
                    await asyncio.to_thread(worker.stop)
                    # Finish the old model task before starting a replacement camera generation.
                    if worker.future and not worker.future.done():
                        await asyncio.wrap_future(worker.future)
                    await self.remove_streams(camera_id)
                    self.revisions.pop(camera_id, None)
            cipher = source_cipher(self.store.settings.source_key)
            for camera_id, row in wanted.items():
                if camera_id in self.workers:
                    continue
                try:
                    url = cipher.decrypt(row["encrypted_source"].encode()).decode()
                    raw, browser = await self.bridge.prepare(camera_id, url)
                    worker = CameraWorker(row, f"{self.store.settings.rtsp_url}/{browser}",
                                          self.store.settings, self.executor, self.events, self.videos)
                    self.workers[camera_id] = worker
                    self.streams[camera_id] = browser
                    self.revisions[camera_id] = row["updated_at"]
                    self.errors.pop(camera_id, None)
                    worker.start()
                except HTTPException as error:
                    self.errors[camera_id] = error.detail
                except Exception:
                    self.errors[camera_id] = "Không thể mở nguồn camera. Kiểm tra địa chỉ, tài khoản và go2rtc."
            self.healthy = True

    async def watch(self):
        while True:
            try:
                await self.reconcile()
            except Exception:
                self.healthy = False
            await asyncio.sleep(5)

    async def write_events(self):
        pending = None
        while True:
            try:
                if pending is None:
                    pending = self.events.get_nowait()
                await self.store.write_event(pending)
                self.videos.persisted(pending["id"])
                self.events.task_done()
                pending = None
            except Empty:
                pass
            except Exception:
                await asyncio.sleep(5)
            await asyncio.sleep(.25)

    def status(self, camera):
        if not camera["enabled"]:
            return {"status": "disabled", "last_frame_at": None, "detection_status": "disabled", "detection_message": None}
        worker = self.workers.get(camera["id"])
        if worker:
            return worker.snapshot()
        return {"status": "offline" if camera["id"] in self.errors else "connecting", "last_frame_at": None,
                "detection_status": "starting", "detection_message": self.errors.get(camera["id"])}
