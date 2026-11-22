"""Xuất video đúng/sai từ báo cáo test để xem và trình bày. Không chọn ngưỡng."""
import argparse
import json
from pathlib import Path
from ..core.config import load_config, inference_config
from ..core.data import write_json
from .demo import run_video
from ..core.model import FallPredictor


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--config")
    args = parser.parse_args()
    config = load_config(args.config)
    predictor = FallPredictor(Path(config["paths"]["model_dir"]) / "best.pt")
    config = inference_config(predictor.config, config)
    report = json.loads((Path(config["paths"]["report_dir"]) / "test_alerts.json").read_text(encoding="utf-8"))
    examples = {}
    for video in report["videos"]:
        if not video["has_valid_predictions"]:
            continue
        positive = bool(video["alerts"])
        category = ("true_positive" if positive else "false_negative") if video["label"] else ("false_positive" if positive else "true_negative")
        if category in examples:
            continue
        output = Path(config["paths"]["demo_dir"]) / (category + ".mp4")
        source = Path(config["paths"]["dataset_root"]) / video["video_id"]
        run_video(source, predictor, config, output=output)
        examples[category] = {"video": video["video_id"], "output": str(output),
                              "has_valid_predictions": video["has_valid_predictions"]}
    write_json(Path(config["paths"]["demo_dir"]) / "index.json", examples)
    print(json.dumps(examples, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
