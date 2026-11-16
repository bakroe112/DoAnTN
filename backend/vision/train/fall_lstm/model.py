"""A small temporal classifier; preprocessing is shared with data preparation."""

from __future__ import annotations

from pathlib import Path
from typing import Any

import numpy as np
import torch
from torch import nn


LABELS = {"No_Fall": 0, "Fall": 1}
PREPROCESSING_VERSION = "coco17-anchor-v1"


def choose_device(requested: str = "auto") -> torch.device:
    """Use CUDA when available, with an explicit CPU fallback for auto mode."""
    requested = str(requested)
    if requested == "auto":
        return torch.device("cuda" if torch.cuda.is_available() else "cpu")
    device = torch.device(requested)
    if device.type == "cuda" and not torch.cuda.is_available():
        raise RuntimeError("CUDA was requested but is unavailable; use device='cpu' or 'auto'.")
    return device


class FallLSTM(nn.Module):
    """30 x 51 keypoint values -> one-layer LSTM(64) -> two logits."""

    def __init__(self, input_size: int = 51, hidden_size: int = 64,
                 num_layers: int = 1, num_classes: int = 2) -> None:
        super().__init__()
        if input_size != 51 or num_classes != 2 or num_layers != 1:
            raise ValueError("This baseline uses 51 inputs, one LSTM layer, and two classes.")
        self.input_size = input_size
        self.hidden_size = hidden_size
        self.num_layers = num_layers
        self.lstm = nn.LSTM(input_size, hidden_size, num_layers, batch_first=True)
        self.classifier = nn.Linear(hidden_size, num_classes)

    def forward(self, sequences: torch.Tensor) -> torch.Tensor:
        if sequences.ndim != 3 or sequences.shape[-1] != self.input_size:
            raise ValueError("Expected a batch with shape [N, T, 51].")
        if sequences.shape[1] == 0:
            raise ValueError("An empty temporal sequence cannot be classified.")
        _, (hidden, _) = self.lstm(sequences)
        return self.classifier(hidden[-1])


def build_model(config: dict[str, Any]) -> FallLSTM:
    settings = config.get("model", {})
    return FallLSTM(
        input_size=int(settings.get("input_size", 51)),
        hidden_size=int(settings.get("hidden_size", 64)),
        num_layers=int(settings.get("num_layers", 1)),
        num_classes=int(settings.get("num_classes", 2)),
    )


def load_checkpoint(path: str | Path, device: str = "auto") -> tuple[FallLSTM, dict, torch.device]:
    checkpoint_path = Path(path)
    if not checkpoint_path.is_file():
        raise FileNotFoundError(
            f"LSTM checkpoint not found: {checkpoint_path}. Run python -m vision.train.fall_lstm.automatic run, "
            "then use --config vision/train/artifacts/automatic/config.json for video/camera."
        )
    target = choose_device(device)
    # Only load tensors and primitive metadata, never arbitrary pickled classes.
    checkpoint = torch.load(checkpoint_path, map_location=target, weights_only=True)
    if checkpoint.get("format_version") != 1:
        raise ValueError("Unsupported LSTM checkpoint format.")
    if checkpoint.get("labels") != LABELS:
        raise ValueError("Checkpoint labels must be No_Fall=0 and Fall=1.")
    if checkpoint.get("preprocessing_version") != PREPROCESSING_VERSION:
        raise ValueError("Checkpoint preprocessing does not match coco17-anchor-v1.")
    threshold = float(checkpoint["threshold"])
    if not 0.0 < threshold < 1.0:
        raise ValueError("Invalid probability threshold in checkpoint.")
    network = build_model(checkpoint["config"])
    network.load_state_dict(checkpoint["model_state"])
    network.to(target).eval()
    return network, checkpoint, target


class FallPredictor:
    """Classify one person's raw pose sequence; poor quality returns None."""

    def __init__(self, checkpoint_path: str | Path, device: str = "auto") -> None:
        self.model, self.checkpoint, self.device = load_checkpoint(checkpoint_path, device)
        self.config = self.checkpoint["config"]
        self.threshold = float(self.checkpoint["threshold"])

    def predict_features(self, features: np.ndarray) -> float:
        features = np.asarray(features, dtype=np.float32)
        length = int(self.config.get("sequence", {}).get("length", 30))
        if features.shape != (length, 51) or not np.isfinite(features).all():
            raise ValueError(f"Expected finite normalized features with shape [{length}, 51].")
        tensor = torch.from_numpy(features).unsqueeze(0).to(self.device)
        with torch.inference_mode():
            return float(torch.softmax(self.model(tensor), dim=1)[0, 1].item())

    def predict(self, sequence: np.ndarray) -> float | None:
        from .preprocessing import normalize_sequence

        sequence = np.asarray(sequence, dtype=np.float32)
        length = int(self.config.get("sequence", {}).get("length", 30))
        if sequence.shape != (length, 17, 3):
            raise ValueError(f"Expected raw keypoints with shape [{length}, 17, 3].")
        normalized = normalize_sequence(sequence, self.config.get("quality", {}))
        if normalized is None:
            return None
        return self.predict_features(normalized)
