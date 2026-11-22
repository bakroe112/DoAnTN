"""Chạy toàn bộ quy trình từ backend:

python -m vision.train.fall_lstm.scripts.automatic run

Đọc từ trên xuống: lấy khớp -> chuẩn bị -> train -> chọn ngưỡng -> đánh giá.
Mỗi bước có thể chạy riêng bằng cách thay "run" bằng tên bước.
"""
import argparse
import json
from pathlib import Path

from ..core.config import load_config
from ..training.prepare import extract, prepare
from ..training.training import train
from ..training.calibration import calibrate
from ..inference.evaluation import evaluate


def automatic_config(path=None):
    cfg = load_config(path)
    root = Path(cfg.get("automatic_root", Path(cfg["paths"]["model_dir"]).parent))
    cfg["paths"].update(model_dir=str(root / "model"), report_dir=str(root / "reports"),
                        manifest=str(root / "manifest.json"), splits=str(root / "splits.json"),
                        windows_dir=str(root))
    cfg["supervision"] = "video_mil_max"
    cfg["automatic_root"] = str(root)
    return cfg


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    steps = {
        "extract": extract,
        "prepare": prepare,
        "train": train,
        "calibrate": calibrate,
        "evaluate": evaluate,
    }
    parser.add_argument("command", choices=[*steps, "run"])
    parser.add_argument("--config", type=Path)
    args = parser.parse_args(argv)
    config = automatic_config(args.config)

    # Dùng dict để thấy rõ tên lệnh tương ứng với hàm nào.
    selected = list(steps) if args.command == "run" else [args.command]
    try:
        for name in selected:
            print(f"\nBước: {name}", flush=True)
            report = steps[name](config)
            print(json.dumps(report, ensure_ascii=False, indent=2), flush=True)
    except (ValueError, OSError, KeyError, RuntimeError) as error:
        parser.exit(2, f"Không thể tiếp tục: {error}\n")


if __name__ == "__main__":
    main()
