"""Encode timestamped frames without blocking capture or the async event loop."""
from bisect import bisect_right
from datetime import datetime, timedelta
from pathlib import Path
import subprocess

import imageio_ffmpeg

from .video_buffer import FPS


def encode_clip(clip, directory):
    if not clip.frames:
        raise ValueError("No frames recorded")
    directory = Path(directory)
    directory.mkdir(parents=True, exist_ok=True)
    # Callers use a private TemporaryDirectory, never a client-supplied path.
    images = directory / "frames.mjpeg"
    output = directory / "video.mp4"
    times = [sample[0] for sample in clip.frames]
    count = max(1, round((times[-1] - times[0]) * FPS) + 1)
    with images.open("wb") as stream:
        for index in range(count):
            position = bisect_right(times, times[0] + index / FPS) - 1
            stream.write(clip.frames[max(0, position)][1])
    command = [imageio_ffmpeg.get_ffmpeg_exe(), "-hide_banner", "-loglevel", "error", "-y",
               "-f", "image2pipe", "-framerate", str(FPS), "-vcodec", "mjpeg", "-i", str(images),
               "-an", "-vf", "scale=trunc(iw/2)*2:trunc(ih/2)*2,setsar=1", "-c:v", "libx264",
               "-preset", "veryfast", "-crf", "25", "-maxrate", "1500k", "-bufsize", "3000k",
               "-threads", "1", "-pix_fmt", "yuv420p", "-movflags", "+faststart", str(output)]
    subprocess.run(command, check=True, capture_output=True, timeout=45,
                   creationflags=subprocess.CREATE_NO_WINDOW if hasattr(subprocess, "CREATE_NO_WINDOW") else 0)
    if not output.is_file() or not 0 < output.stat().st_size <= 6 * 1024 * 1024:
        raise ValueError("Encoded video exceeds storage limit")
    occurred = datetime.fromisoformat(clip.event["occurred_at"])
    started = occurred + timedelta(seconds=times[0] - clip.timestamp)
    ended = started + timedelta(seconds=count / FPS)
    return output, started.isoformat(), ended.isoformat()
