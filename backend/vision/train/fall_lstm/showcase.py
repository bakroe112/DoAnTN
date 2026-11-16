"""Render measured held-out examples of correct decisions and mistakes."""
from __future__ import annotations

import argparse
import copy
import hashlib
import json
from pathlib import Path

from .runtime import confirmation_delay


CASES = ("true_positive", "true_negative", "false_positive", "false_negative")
CASE_TITLES = {
    "true_positive": "Có ngã, có cảnh báo trong khoảng sự kiện",
    "true_negative": "Không ngã, không có cảnh báo trong phần đã theo dõi",
    "false_positive": "Không ngã, có cảnh báo nhầm",
    "false_negative": "Có ngã, chưa có cảnh báo khớp sự kiện",
}
MATCH_DELAY_SECONDS = 3.0


def classify_case(video: dict, timeline: dict, config: dict) -> dict:
    """Classify a measured timeline, keeping warm-up/truncation visible.

    A positive event matches an alert from onset through impact + 3 seconds.
    This is a fixed display rule, never a threshold tuned using test outcomes.
    It does not turn these examples into an event-level evaluation benchmark.
    """
    valid = bool(timeline.get("has_valid_predictions", timeline.get("statistics", {}).get("valid_inferences", 0) > 0))
    usable = bool(timeline.get("has_usable_observations", valid))
    eligible = float(timeline.get("alert_eligible_seconds", 0))
    duration = float(timeline.get("duration_seconds", timeline.get("processed_seconds", 0)))
    alerts = timeline.get("alerts", [])
    matched = []
    for alert in alerts:
        if video.get("track_id") is not None and int(alert["track_id"]) != int(video["track_id"]):
            continue
        if any(float(event["start"]) - 1e-6 <= float(alert["time"]) <= float(event["end"]) + MATCH_DELAY_SECONDS + 1e-6
               for event in video.get("events", [])):
            matched.append(alert)
    events = video.get("events", [])
    first_prediction_possible = (config["sequence"]["length"] - 1) / config["sequence"]["fps"]
    confirm = confirmation_delay(config)
    truncated = any(duration < max(first_prediction_possible, float(event["end"])) + confirm
                    for event in events)
    case = None
    reason = None
    if not usable:
        reason = "Không có dữ liệu mô hình hoặc tư thế hợp lệ; không dùng làm ví dụ đúng/sai."
    elif int(video["label"]) == 0:
        if alerts:
            case = "false_positive"
        elif eligible > 0:
            case = "true_negative"
        else:
            reason = "Clip kết thúc trước khi đủ thời gian xác nhận; không coi là ví dụ đúng."
    elif matched:
        case = "true_positive"
    elif eligible > 0:
        case = "false_negative"
    else:
        reason = "Có ngã nhưng chưa có thời gian theo dõi đủ để kiểm tra cảnh báo."
    return {"case": case, "reason": reason, "matched_alerts": matched,
            "truncated_confirmation": truncated, "has_valid_predictions": valid,
            "has_usable_observations": usable,
            "alert_eligible_seconds": eligible, "duration_seconds": duration,
            "match_rule": f"onset <= alert <= impact + {MATCH_DELAY_SECONDS:g}s; same annotated track when specified"}


def select_candidates(report: dict, manifest: dict, config: dict) -> dict[str, list[dict]]:
    by_id = {video["video_id"]: video for video in manifest["videos"]}
    selected = {case: [] for case in CASES}
    for timeline in report["videos"]:
        video = by_id[timeline["video_id"]]
        decision = classify_case(video, timeline, config)
        if decision["case"] is not None:
            selected[decision["case"]].append({"video": video, "timeline": timeline, "decision": decision})
    for candidates in selected.values():
        candidates.sort(key=lambda item: (item["decision"]["truncated_confirmation"],
                                           -item["decision"]["alert_eligible_seconds"], item["video"]["video_id"]))
    return selected


def build_showcase(config: dict, checkpoint: Path, split: str = "test", per_case: int = 1) -> dict:
    from .data import load_manifest
    from .demo import run_replay, run_video
    from .extract import file_sha256
    from .model import FallPredictor

    if split not in ("val", "test") or per_case < 1:
        raise ValueError("Use held-out val/test and per_case >= 1")
    checkpoint_sha = file_sha256(checkpoint)
    predictor = FallPredictor(checkpoint, config.get("training", {}).get("device", "auto"))
    if file_sha256(checkpoint) != checkpoint_sha:
        raise ValueError("Checkpoint changed while loading")
    effective = copy.deepcopy(predictor.config)
    effective["paths"] = config["paths"]
    manifest_path = Path(config["paths"]["manifest"])
    split_path = Path(config["paths"]["splits"])
    output_dir = Path(config["paths"]["demo_dir"]) / split
    output_dir.mkdir(parents=True, exist_ok=True)
    replay = run_replay(predictor, effective, manifest_path, split_path, split, output_dir / "replay.json")
    if not replay["complete"]:
        raise ValueError("Showcase requires caches for every selected held-out video; complete extraction first")
    manifest = load_manifest(manifest_path)
    candidates = select_candidates(replay, manifest, effective)
    cases = {case: [] for case in CASES}
    mismatches = []
    attempted = set()
    dataset_root = Path(config["paths"]["dataset_root"]).resolve()
    for expected_case in CASES:
        for item in candidates[expected_case]:
            if len(cases[expected_case]) >= per_case:
                break
            video = item["video"]
            if video["video_id"] in attempted:
                continue
            attempted.add(video["video_id"])
            source = (dataset_root / video["path"]).resolve()
            if not source.is_relative_to(dataset_root):
                raise ValueError("Showcase source must remain inside the dataset")
            stat = source.stat()
            if stat.st_size != video["size_bytes"] or stat.st_mtime_ns != video["mtime_ns"]:
                raise ValueError(f"Source changed after reviewed replay: {video['video_id']}")
            slug = hashlib.sha256(video["video_id"].encode()).hexdigest()[:12]
            output = output_dir / f"{expected_case}_{slug}.mp4"
            summary = output.with_suffix(".json")
            rendered = run_video(source, predictor, effective, output, summary)
            decision = classify_case(video, rendered, effective)
            actual_case = decision["case"]
            record = {"video_id": video["video_id"], "label": video["label"], "events": video.get("events", []),
                      "expected_case_from_cache": expected_case, **decision,
                      "video": output.name, "summary": summary.name, "alerts": rendered["alerts"],
                      "monitoring_coverage_fraction": rendered["monitoring_coverage_fraction"]}
            if actual_case == expected_case:
                cases[actual_case].append(record)
            else:
                # Preserve the measured discrepancy; do not call a changed render
                # a correct/mistaken example using only its earlier cached result.
                mismatches.append(record)
    index = {"split": split, "checkpoint": str(checkpoint), "checkpoint_sha256": checkpoint_sha,
             "threshold": predictor.threshold, "threshold_source": "frozen validation checkpoint",
             "provenance": predictor.checkpoint["provenance"], "per_case_requested": per_case,
             "candidate_counts": {case: len(items) for case, items in candidates.items()},
             "cases": cases, "unavailable": [case for case in CASES if len(cases[case]) < per_case],
             "render_differences_from_cache": mismatches,
             "limitations": ["These are measured examples, not additional model selection or test tuning.",
                             "No-prediction clips and clips with zero alert-eligible duration cannot establish a true negative.",
                             "False-negative examples may be truncated; inspect truncated_confirmation and coverage.",
                             "Short videos do not establish long-term immobility or field reliability."]}
    (output_dir / "index.json").write_text(json.dumps(index, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    lines = ["# Video demo đo được", "", f"Tập `{split}`, ngưỡng xác suất đã chốt bằng validation: `{predictor.threshold:.3f}`.",
             "Không điều chỉnh ngưỡng từ các video này. Mỗi video được chạy lại toàn bộ bằng đúng pipeline đang dùng khi demo.", "",
             "Một cảnh báo khớp sự kiện khi từ lúc bắt đầu ngã đến 3 giây sau mốc chạm đất/kết thúc đã gán nhãn, cùng ID nếu được chỉ định.",
             "Đây là quy tắc chọn ví dụ; kết quả precision/recall/F1 chính nằm trong báo cáo đánh giá.", ""]
    for case in CASES:
        lines.extend([f"## {CASE_TITLES[case]}", ""])
        if not cases[case]:
            lines.extend(["Chưa có ví dụ đo được đủ điều kiện trong lần chạy này.", ""])
        for record in cases[case]:
            note = " Clip có thể kết thúc trước khi đủ thời gian xác nhận." if record["truncated_confirmation"] else ""
            lines.extend([f"- [{record['video_id']}]({record['video']}) — "
                          f"theo dõi có thể xác nhận {record['alert_eligible_seconds']:.2f}s; "
                          f"cảnh báo: {len(record['alerts'])}.{note} [Chi tiết]({record['summary']})", ""])
    lines.extend(["Video ngắn không chứng minh theo dõi bất động lâu hoặc độ ổn định ngoài thực tế.",
                  "Các trường hợp chưa có ví dụ được ghi rõ trong `index.json`; không tạo ca nhầm giả để đủ danh sách.", ""])
    if mismatches:
        lines.extend(["Một số lần chạy lại cho kết quả khác cache; xem `render_differences_from_cache` trong index trước khi trình bày.", ""])
    (output_dir / "README.md").write_text("\n".join(lines), encoding="utf-8")
    return index


def main() -> None:
    from .config import load_config

    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config")
    parser.add_argument("--checkpoint", type=Path)
    parser.add_argument("--split", choices=("val", "test"), default="test")
    parser.add_argument("--per-case", type=int, default=1)
    args = parser.parse_args()
    config = load_config(args.config)
    if args.per_case < 1:
        parser.error("--per-case must be >= 1")
    checkpoint = args.checkpoint or Path(config["paths"]["model_dir"]) / "best.pt"
    try:
        index = build_showcase(config, checkpoint, args.split, args.per_case)
    except (FileNotFoundError, ValueError, RuntimeError) as error:
        parser.exit(2, f"{error}\n")
    print(json.dumps({"cases": {case: len(items) for case, items in index["cases"].items()},
                      "unavailable": index["unavailable"],
                      "output": str(Path(config["paths"]["demo_dir"]) / args.split / "index.json")}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
