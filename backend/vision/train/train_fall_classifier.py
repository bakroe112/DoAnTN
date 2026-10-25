"""
Bước 2: Train MLP classifier từ keypoints_dataset.csv

Output: model/fall_classifier.pkl  (sklearn MLP)
        model/scaler.pkl            (StandardScaler)
        model/label_encoder.pkl     (nếu cần)
"""

import numpy as np
import pandas as pd
import pickle
import os
from pathlib import Path

from sklearn.neural_network import MLPClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.metrics import (classification_report, confusion_matrix,
                              ConfusionMatrixDisplay)
import matplotlib.pyplot as plt

# ── Config ───────────────────────────────────────────────────────────────────
CSV_PATH   = Path("keypoints_dataset.csv")
MODEL_DIR  = Path("model/classifier")
MODEL_DIR.mkdir(parents=True, exist_ok=True)

# ── Load data ─────────────────────────────────────────────────────────────────
print("Loading dataset...")
df = pd.read_csv(CSV_PATH)
print(f"  Total samples : {len(df)}")
print(f"  Fall (1)      : {(df['label'] == 1).sum()}")
print(f"  Normal (0)    : {(df['label'] == 0).sum()}")

X = df.drop("label", axis=1).values.astype(np.float32)
y = df["label"].values

# ── Xử lý NaN (keypoint không detect được = 0) ───────────────────────────────
X = np.nan_to_num(X, nan=0.0)

# ── Split ─────────────────────────────────────────────────────────────────────
X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42, stratify=y
)

# ── Normalize ────────────────────────────────────────────────────────────────
scaler = StandardScaler()
X_train = scaler.fit_transform(X_train)
X_test  = scaler.transform(X_test)

# ── Train MLP ────────────────────────────────────────────────────────────────
print("\nTraining MLP classifier...")
clf = MLPClassifier(
    hidden_layer_sizes=(128, 64, 32),  # 3 hidden layers
    activation="relu",
    solver="adam",
    max_iter=500,
    random_state=42,
    early_stopping=True,
    validation_fraction=0.1,
    verbose=True,
    learning_rate_init=0.001,
)
clf.fit(X_train, y_train)

# ── Evaluate ──────────────────────────────────────────────────────────────────
print("\n=== Kết quả trên Test Set ===")
y_pred = clf.predict(X_test)
print(classification_report(y_test, y_pred, target_names=["Normal", "Fall"]))

# Cross-validation
cv_scores = cross_val_score(clf, X, y, cv=5, scoring="f1")
print(f"Cross-val F1 (5-fold): {cv_scores.mean():.3f} ± {cv_scores.std():.3f}")

# Confusion matrix
cm = confusion_matrix(y_test, y_pred)
disp = ConfusionMatrixDisplay(confusion_matrix=cm, display_labels=["Normal", "Fall"])
disp.plot(cmap="Blues")
plt.title("Confusion Matrix - Fall Classifier")
plt.savefig(MODEL_DIR / "confusion_matrix.png", dpi=150)
print(f"  Saved confusion matrix → {MODEL_DIR / 'confusion_matrix.png'}")
plt.close()

# Loss curve
plt.figure()
plt.plot(clf.loss_curve_, label="Training Loss")
if clf.validation_scores_ is not None:
    # Convert validation score to loss-like for visualization
    val_loss = [1 - s for s in clf.validation_scores_]
    plt.plot(val_loss, label="Validation Loss")
plt.xlabel("Iteration")
plt.ylabel("Loss")
plt.title("Training Loss Curve")
plt.legend()
plt.savefig(MODEL_DIR / "loss_curve.png", dpi=150)
print(f"  Saved loss curve      → {MODEL_DIR / 'loss_curve.png'}")
plt.close()

# ── Save model ────────────────────────────────────────────────────────────────
with open(MODEL_DIR / "fall_classifier.pkl", "wb") as f:
    pickle.dump(clf, f)
with open(MODEL_DIR / "scaler.pkl", "wb") as f:
    pickle.dump(scaler, f)

print(f"\n✓ Model saved → {MODEL_DIR}/fall_classifier.pkl")
print(f"✓ Scaler saved → {MODEL_DIR}/scaler.pkl")
