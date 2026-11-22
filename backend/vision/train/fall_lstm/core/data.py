"""Kiểm kê video Fall/No_Fall và nối các nhóm để tránh trùng tập dữ liệu."""
import hashlib
import json
import re
import random
from collections import defaultdict
from pathlib import Path
import numpy as np

VIDEO_EXTENSIONS = {".mp4", ".avi", ".mov", ".mkv"}


def write_json(path: Path, value) -> None:
    path = Path(path)
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_suffix(path.suffix + ".tmp")
    temporary.write_text(json.dumps(value, ensure_ascii=False, indent=2), encoding="utf-8")
    temporary.replace(path)


def manifest_digest(manifest: dict) -> str:
    return hashlib.sha256(json.dumps(manifest, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def cache_path(cache_dir: Path, video_id: str) -> Path:
    return Path(cache_dir) / (hashlib.sha256(video_id.encode()).hexdigest()[:20] + ".npz")


def verified_cache(config, video):
    """Không dùng nhầm khớp đã bị thay đổi sau bước chuẩn bị dữ liệu."""
    path = cache_path(Path(config["paths"]["cache_dir"]), video["video_id"])
    if hashlib.sha256(path.read_bytes()).hexdigest() != video["cache_sha256"]:
        raise ValueError(f"Cache đã đổi, cần prepare/train lại: {video['video_id']}")
    return path


def load_manifest(path: Path) -> dict:
    value = json.loads(Path(path).read_text(encoding="utf-8-sig"))
    if value.get("version") != 1 or not isinstance(value.get("videos"), list):
        raise ValueError("Unsupported manifest; expected version=1 and videos list")
    ids = [r["video_id"] for r in value["videos"]]
    if len(ids) != len(set(ids)):
        raise ValueError("Duplicate video_id in manifest")
    for row in value["videos"]:
        if row.get("label") not in (0, 1):
            raise ValueError(f"Invalid label: {row['video_id']}")
        relative = Path(row["path"])
        if relative.is_absolute() or ".." in relative.parts:
            raise ValueError(f"Video path must stay inside dataset_root: {relative}")
        if "fall_dataset_old" in relative.parts:
            raise ValueError("fall_dataset_old is not an allowed source")
    return value




def inventory(dataset_root: Path) -> dict:
    """Lấy nhãn từ tên thư mục: No_Fall=0, Fall=1; không gán nhãn bằng tay."""
    root = Path(dataset_root).resolve()
    if root.name == "fall_dataset_old":
        raise ValueError("Chỉ dùng dữ liệu trong fall_dataset.")
    rows = []
    for folder, label in (("No_Fall", 0), ("Fall", 1)):
        raw = root / folder / "Raw_Video"
        if not raw.is_dir():
            raise FileNotFoundError(raw)
        for path in sorted(raw.rglob("*")):
            if not path.is_file() or path.suffix.lower() not in VIDEO_EXTENSIONS:
                continue
            video_id = path.relative_to(root).as_posix()
            stat = path.stat()
            rows.append({"video_id": video_id, "path": video_id, "label": label,
                         "size_bytes": stat.st_size, "mtime_ns": stat.st_mtime_ns})
    return {"version": 1, "dataset_root": str(root), "videos": rows}


def group_components(rows: list[dict]) -> dict[str, str]:
    """Gộp video có chung nhóm/tệp trùng để chúng không lọt sang tập khác."""
    parent = {r["video_id"]: r["video_id"] for r in rows}
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    def union(a, b):
        a, b = find(a), find(b)
        if a != b:
            parent[max(a, b)] = min(a, b)
    index = {}
    for row in rows:
        for key in ("group_id", "subject_id", "session_id", "sha256"):
            value = str(row.get(key, "")).strip()
            if value:
                token = (key, value)
                if token in index:
                    union(row["video_id"], index[token])
                else:
                    index[token] = row["video_id"]
    return {vid: find(vid) for vid in parent}


LIMITATIONS = [
    "Labels and metrics are per video, not per window, person, or confirmed alert.",
    "Filename episode/date groups and exact duplicates are kept together; sources and people may occur in multiple splits. This is not cross-subject validation.",
    "Short clips, missing poses, and untrackable motion are excluded and reported, not counted as correct predictions.",
    "A positive video may not contain a usable fall window; weak labels can be noisy.",
    "Alert thresholds are calibrated on validation replay; short clips may end before the five-second immobility branch. Long-term field false alerts remain unmeasured.",
]


def file_sha256(path: Path) -> str:
    """Dấu vân tay của tệp: phát hiện video trùng hoặc trọng số bị đổi."""
    digest = hashlib.sha256()
    with path.open("rb") as stream:
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(block)
    return digest.hexdigest()


def source_group(video_id):
    """Nhóm theo tên/ngày quay; tên file chưa chứng minh được danh tính người."""
    stem = Path(video_id).stem
    date = re.match(r"^(\d{8})_\d{6}", stem)
    if date:
        return "date_" + date[1]
    stem = re.sub(r"(?:_resized|_cam\d+)+$", "", stem, flags=re.I)
    numbered = re.fullmatch(r"([A-Za-z]+)_(?:[A-Za-z]+_?)?(\d+)", stem)
    if numbered:
        # Cùng mã cảnh quay thì gom chung, kể cả khác góc máy hoặc nhãn.
        return f"episode_{numbered[1].upper()}_{int(numbered[2])}"
    return "episode_" + stem.casefold()


def split_videos(manifest, seed, ratios):
    """Chia theo nhóm, gần tỉ lệ 70/15/15; giữ nguyên các tập đã khóa trước đó."""
    rows = manifest["videos"]
    components = group_components(rows)
    groups = defaultdict(list)
    for row in rows:
        groups[components[row["video_id"]]].append(row)
    totals = np.array([sum(r["label"] == label for r in rows) for label in (0, 1)])
    for label in (0, 1):
        if sum(any(r["label"] == label for r in g) for g in groups.values()) < 3:
            raise ValueError(f"Automatic source groups cannot form three splits with label {label}.")
    target = np.asarray(ratios)[:, None] * totals
    rng, best = random.Random(seed), None
    locked = {group: members[0].get("locked_split") for group, members in groups.items()}
    parts = ("train", "val", "test")
    for _ in range(64):
        names = [group for group in groups if not locked[group]]
        rng.shuffle(names)
        names.sort(key=lambda g: len(groups[g]), reverse=True)
        counts = np.zeros((3, 2))
        assignments = [[], [], []]
        for group, part in locked.items():
            if part:
                i = parts.index(part)
                assignments[i].extend(row["video_id"] for row in groups[group])
                counts[i] += [sum(row["label"] == label for row in groups[group]) for label in (0, 1)]
        for name in names:
            vector = np.array([sum(r["label"] == label for r in groups[name]) for label in (0, 1)])
            choices = []
            for i in range(3):
                trial = counts.copy()
                trial[i] += vector
                score = np.square((trial - target) / np.maximum(target, 1)).sum() + (trial == 0).sum() * 1000
                choices.append((score, rng.random(), i))
            i = min(choices)[2]
            counts[i] += vector
            assignments[i].extend(r["video_id"] for r in groups[name])
        score = np.square((counts - target) / np.maximum(target, 1)).sum() + (counts == 0).sum() * 1000
        if best is None or score < best[0]:
            best = score, assignments, counts
    if (best[2] == 0).any():
        raise ValueError("Cannot form three automatic source-group splits with both labels.")
    return {"manifest_sha256": manifest_digest(manifest), "seed": seed,
            "group_method": "normalized_filename_episode_or_date_plus_exact_dedup_unverified_identity",
            "splits": {s: sorted(ids) for s, ids in zip(("train", "val", "test"), best[1])},
            "counts": {s: dict(zip(("No_Fall", "Fall"), map(int, c)))
                       for s, c in zip(("train", "val", "test"), best[2])}, "limitations": LIMITATIONS}
