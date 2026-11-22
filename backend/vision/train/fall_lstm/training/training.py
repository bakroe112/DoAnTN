"""Huấn luyện LSTM bằng nhãn video: dự đoán -> tính sai số -> cập nhật trọng số.

Train dùng để học. Validation dùng chọn model/ngưỡng. Test chỉ để đánh giá cuối.
"""
import os
import random
from pathlib import Path
import numpy as np
import torch
from torch import nn

from ..core.data import LIMITATIONS, write_json
from ..core.model import LABELS, PREPROCESSING_VERSION, build_model, choose_device, load_checkpoint
from .preprocessing import flip_windows
from .prepare import load_bags


def seed_everything(seed: int) -> None:
    """Cố định phần ngẫu nhiên để dễ chạy lại và so sánh các lần train."""
    os.environ.setdefault("CUBLAS_WORKSPACE_CONFIG", ":4096:8")
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)
    torch.backends.cudnn.benchmark = False
    torch.backends.cudnn.deterministic = True
    torch.use_deterministic_algorithms(True, warn_only=True)


def binary_metrics(labels: np.ndarray, probabilities: np.ndarray, threshold: float) -> dict:
    """Đếm đúng/sai: ma trận có hàng là nhãn thật, cột là nhãn dự đoán."""
    labels = np.asarray(labels).reshape(-1)
    probabilities = np.asarray(probabilities, dtype=np.float64).reshape(-1)
    if labels.size == 0 or labels.shape != probabilities.shape:
        raise ValueError("Metrics require equal, nonempty label/probability vectors.")
    if not np.isin(labels, [0, 1]).all() or not np.isfinite(probabilities).all():
        raise ValueError("Metrics require binary labels and finite probabilities.")
    labels = labels.astype(np.int64)
    if (probabilities < 0).any() or (probabilities > 1).any() or not 0 < threshold < 1:
        raise ValueError("Invalid probabilities or threshold.")
    prediction = (probabilities >= threshold).astype(np.int64)
    tn = int(np.sum((labels == 0) & (prediction == 0)))  # Đúng: không ngã.
    fp = int(np.sum((labels == 0) & (prediction == 1)))  # Báo ngã nhầm.
    fn = int(np.sum((labels == 1) & (prediction == 0)))  # Bỏ sót ngã.
    tp = int(np.sum((labels == 1) & (prediction == 1)))  # Đúng: có ngã.
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return {
        "threshold": float(threshold), "samples": int(labels.size),
        "precision_fall": precision, "recall_fall": recall, "f1_fall": f1, "f2_fall": 5 * precision * recall / (4 * precision + recall) if precision + recall else 0.0,
        "confusion_matrix": [[tn, fp], [fn, tp]],
        "class_order": ["No_Fall", "Fall"],
        "positive_support": tp + fn, "negative_support": tn + fp,
    }


def select_threshold(labels: np.ndarray, probabilities: np.ndarray,
                     candidates: list[float] | None = None) -> tuple[float, dict]:
    """Thử các ngưỡng trên validation; ưu tiên F2 để giảm bỏ sót ngã."""
    candidates = candidates or [round(t / 100, 2) for t in range(10, 96, 5)]
    if len(set(np.asarray(labels).tolist())) != 2:
        raise ValueError("Threshold selection requires both classes in validation.")
    measured = [binary_metrics(labels, probabilities, float(t)) for t in candidates]
    best = max(measured, key=lambda m: (
        m["f2_fall"], m["recall_fall"], m["precision_fall"],
        -abs(m["threshold"] - 0.5), m["threshold"],
    ))
    return best["threshold"], best


def bag_logits(model, features, offsets):
    """Lấy đoạn có bằng chứng ngã mạnh nhất làm điểm của cả video.

    Video Fall vẫn có thể chứa đoạn đứng/đi bình thường trước cú ngã.
    offsets lưu vị trí bắt đầu/kết thúc các đoạn thuộc từng video.
    """
    logits = model(features)
    margins = logits[:, 1] - logits[:, 0]
    video_scores = []
    for start, end in zip(offsets[:-1], offsets[1:]):
        video_scores.append(margins[start:end].max())
    maxima = torch.stack(video_scores)
    return torch.stack((torch.zeros_like(maxima), maxima), dim=1)


def batches(data, indices, batch_size):
    """Mỗi lượt học lấy một nhóm video, kèm toàn bộ các đoạn của chúng."""
    for start in range(0, len(indices), batch_size):
        chosen = indices[start:start + batch_size]
        windows = []
        boundaries = [0]
        for video in chosen:
            first, last = data["offsets"][video:video + 2]
            windows.append(data["X"][first:last])
            boundaries.append(boundaries[-1] + last - first)
        yield np.concatenate(windows), boundaries, data["y"][chosen]


def probabilities(model, data, device, batch_size):
    """Lấy xác suất Fall của từng video; không cập nhật trọng số."""
    model.eval()
    result = []
    with torch.inference_mode():
        for xs, offsets, _ in batches(data, np.arange(len(data["y"])), batch_size):
            scores = bag_logits(model, torch.from_numpy(xs).to(device), offsets)
            result.extend(torch.softmax(scores, dim=1)[:, 1].cpu().tolist())
    return np.asarray(result)


def train(cfg):
    """Bước 3: mạng dự đoán, so với nhãn video rồi điều chỉnh trọng số."""
    settings = cfg["training"]
    seed_everything(settings["seed"])
    torch.set_num_threads(int(settings.get("cpu_threads", 4)))
    device = choose_device(settings["device"])
    # 1. Đọc dữ liệu và tạo mạng chưa học. Tập test không tham gia bước này.
    training = load_bags(cfg, "train")
    validation = load_bags(cfg, "val")
    model = build_model(cfg).to(device)
    optimizer = torch.optim.Adam(model.parameters(), lr=settings["learning_rate"])
    criterion = nn.CrossEntropyLoss()
    rng = np.random.default_rng(settings["seed"])
    batch_size = min(settings["batch_size"], 16)  # Mỗi video chứa nhiều đoạn, tránh đầy GPU.
    destination = Path(cfg["paths"]["model_dir"])
    destination.mkdir(parents=True, exist_ok=True)
    history = []
    best_f2 = -1.
    epochs_without_improvement = 0
    for epoch in range(1, settings["epochs"] + 1):
        # 2. Một epoch là một lần học qua toàn bộ video train.
        model.train()
        total_loss = 0.
        for xs, offsets, ys in batches(training, rng.permutation(len(training["y"])), batch_size):
            xs = flip_windows(xs, rng, settings["flip_probability"])
            optimizer.zero_grad(set_to_none=True)
            logits = bag_logits(model, torch.from_numpy(xs).to(device), offsets)
            # So sánh dự đoán với nhãn thật để biết model đang sai bao nhiêu.
            loss = criterion(logits, torch.from_numpy(ys).to(device))
            if not torch.isfinite(loss):
                raise RuntimeError("Nonfinite video-MIL training loss")
            loss.backward()  # Tính mức ảnh hưởng của từng trọng số đến sai số.
            nn.utils.clip_grad_norm_(model.parameters(), 5.)  # Tránh cập nhật quá mạnh.
            optimizer.step()  # Điều chỉnh trọng số để giảm sai số.
            total_loss += loss.item() * len(ys)
        # 3. Đo trên validation sau mỗi epoch để chọn lần học tốt nhất.
        scores = probabilities(model, validation, device, batch_size)
        threshold, metrics = select_threshold(validation["y"], scores)
        record = {"epoch": epoch, "train_loss": total_loss / len(training["y"]), **metrics}
        history.append(record)
        print(f"epoch={epoch:02d} loss={record['train_loss']:.4f} val_video_f2={metrics['f2_fall']:.4f} threshold={threshold:.2f}", flush=True)
        if metrics["f2_fall"] > best_f2 + 1e-12:
            best_f2 = metrics["f2_fall"]
            epochs_without_improvement = 0
            # 4. Lưu cả trọng số và cấu hình để camera dùng đúng cách đã train.
            checkpoint = {"format_version": 4, "model_state": model.state_dict(), "config": cfg,
                          "labels": LABELS, "preprocessing_version": PREPROCESSING_VERSION,
                          "threshold": threshold, "threshold_source": "validation_only",
                          "supervision": "video_mil_max", "best_epoch": epoch, "validation_metrics": metrics,
                          "provenance": {**training["provenance"], "train_bags_sha256": training["file_sha256"],
                                         "val_bags_sha256": validation["file_sha256"]}, "limitations": LIMITATIONS}
            temporary = destination / "best.pt.tmp"
            torch.save(checkpoint, temporary)
            temporary.replace(destination / "best.pt")
        else:
            epochs_without_improvement += 1
        write_json(destination / "history.json", history)
        # Dừng sớm nếu nhiều epoch liên tiếp không tốt hơn.
        if epochs_without_improvement >= settings["patience"]:
            break
    _, checkpoint, _ = load_checkpoint(destination / "best.pt", "cpu")
    summary = {"status": "trained", "device": str(device), "train_videos": len(training["y"]),
               "validation_videos": len(validation["y"]), "epochs_completed": len(history),
               "best_epoch": checkpoint["best_epoch"], "validation_metrics": checkpoint["validation_metrics"],
               "test_evaluated": False, "limitations": LIMITATIONS}
    write_json(destination / "training_summary.json", summary)
    return summary
