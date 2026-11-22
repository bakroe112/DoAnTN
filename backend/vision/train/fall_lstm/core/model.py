"""Mạng AI gồm một lớp LSTM và một lớp phân loại.

Mỗi mẫu có 17 khớp x (x, y, độ tin cậy) = 51 số.
LSTM đọc 5 mẫu liên tiếp rồi dự đoán No_Fall hoặc Fall.
Phần cuối file dùng để nạp model đã học từ best.pt.
"""

from __future__ import annotations

from pathlib import Path
from typing import Any

import numpy as np
import torch
from torch import nn


from ..training.preprocessing import PREPROCESSING_VERSION

LABELS = {"No_Fall": 0, "Fall": 1}


def choose_device(requested: str = "auto") -> torch.device:
    """Dùng GPU nếu có; máy không có GPU thì chạy bằng CPU."""
    requested = str(requested)
    if requested == "auto":
        return torch.device("cuda" if torch.cuda.is_available() else "cpu")
    device = torch.device(requested)
    if device.type == "cuda" and not torch.cuda.is_available():
        raise RuntimeError("Máy không có CUDA; dùng device='cpu' hoặc 'auto'.")
    return device


class FallLSTM(nn.Module):
    """Đọc 5 mẫu khớp, ghi nhớ chuyển động bằng 64 nút, trả về 2 điểm số."""

    def __init__(self, input_size: int = 51, hidden_size: int = 64,
                 num_layers: int = 1, num_classes: int = 2) -> None:
        super().__init__()
        if input_size != 51 or num_classes != 2 or num_layers != 1:
            raise ValueError("Mạng này dùng 51 đầu vào, một lớp LSTM và hai nhãn.")
        self.input_size = input_size
        self.hidden_size = hidden_size
        self.num_layers = num_layers
        # LSTM học cách các khớp thay đổi theo thời gian.
        self.lstm = nn.LSTM(input_size, hidden_size, num_layers, batch_first=True)
        self.classifier = nn.Linear(hidden_size, num_classes)  # 64 giá trị -> No_Fall và Fall.

    def forward(self, sequences: torch.Tensor) -> torch.Tensor:
        if sequences.ndim != 3 or sequences.shape[-1] != self.input_size:
            raise ValueError("Đầu vào phải có dạng [số chuỗi, số mẫu, 51].")
        if sequences.shape[1] == 0:
            raise ValueError("Không thể dự đoán một chuỗi rỗng.")
        # Trạng thái cuối đã tổng hợp chuyển động của cả chuỗi.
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
            f"Không có model LSTM: {checkpoint_path}. "
            "Chạy python -m vision.train.fall_lstm.scripts.automatic run để train."
        )
    target = choose_device(device)
    # Đọc trọng số và cấu hình; kiểm tra để tránh dùng nhầm model bản cũ.
    checkpoint = torch.load(checkpoint_path, map_location=target, weights_only=True)
    if checkpoint.get("format_version") != 4:
        raise ValueError("Checkpoint không khớp bản code này; cần train lại bằng automatic run.")
    if checkpoint.get("labels") != LABELS:
        raise ValueError("Nhãn model phải là No_Fall=0 và Fall=1.")
    if checkpoint.get("preprocessing_version") != PREPROCESSING_VERSION:
        raise ValueError(f"Cách chuẩn hóa của model phải là {PREPROCESSING_VERSION}.")
    threshold = float(checkpoint["threshold"])
    if not 0.0 < threshold < 1.0:
        raise ValueError("Ngưỡng xác suất trong model không hợp lệ.")
    from .config import validate_config
    checkpoint["config"] = validate_config(checkpoint["config"])
    network = build_model(checkpoint["config"])
    network.load_state_dict(checkpoint["model_state"])
    network.to(target).eval()
    return network, checkpoint, target


class FallPredictor:
    """Dự đoán cho một người; trả về None nếu chuỗi khớp không đủ chất lượng."""

    def __init__(self, checkpoint_path: str | Path, device: str = "auto") -> None:
        self.model, self.checkpoint, self.device = load_checkpoint(checkpoint_path, device)
        self.config = self.checkpoint["config"]
        self.threshold = float(self.checkpoint["threshold"])

    def predict_features(self, features: np.ndarray) -> float:
        features = np.asarray(features, dtype=np.float32)
        length = int(self.config.get("sequence", {}).get("length", 5))
        if features.shape != (length, 51) or not np.isfinite(features).all():
            raise ValueError(f"Cần chuỗi đã chuẩn hóa dạng [{length}, 51], không chứa NaN.")
        # Thêm chiều số chuỗi: [5, 51] thành [1, 5, 51].
        tensor = torch.from_numpy(features).unsqueeze(0).to(self.device)
        with torch.inference_mode():
            scores = self.model(tensor)
            probabilities = torch.softmax(scores, dim=1)
            # Cột 0 là No_Fall, cột 1 là Fall; lấy xác suất Fall từ 0 đến 1.
            return float(probabilities[0, 1].item())

    def predict(self, sequence: np.ndarray, boxes: np.ndarray) -> float | None:
        from ..training.preprocessing import normalize_sequence

        sequence = np.asarray(sequence, dtype=np.float32)
        length = int(self.config.get("sequence", {}).get("length", 5))
        if sequence.shape != (length, 17, 3):
            raise ValueError(f"Cần chuỗi khớp dạng [{length}, 17, 3].")
        normalized = normalize_sequence(sequence, self.config["quality"], boxes)
        if normalized is None:
            return None
        return self.predict_features(normalized)
