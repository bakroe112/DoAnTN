"""
Split dataset 80% train / 20% valid using sklearn train_test_split.
Move image + label pairs from train/ to valid/ folders.
"""

import os
import shutil
from sklearn.model_selection import train_test_split

# Paths
BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(BASE_DIR, "fall_dataset")
TRAIN_IMAGES = os.path.join(DATASET_DIR, "train", "images")
TRAIN_LABELS = os.path.join(DATASET_DIR, "train", "labels")
VALID_IMAGES = os.path.join(DATASET_DIR, "valid", "images")
VALID_LABELS = os.path.join(DATASET_DIR, "valid", "labels")

VAL_SIZE = 0.2  # 20% for validation
RANDOM_STATE = 42  # for reproducibility


def main():
    # Create valid folders
    os.makedirs(VALID_IMAGES, exist_ok=True)
    os.makedirs(VALID_LABELS, exist_ok=True)

    # List all image files
    image_files = [f for f in os.listdir(TRAIN_IMAGES) if f.endswith(".jpg")]
    print(f"Total images found: {len(image_files)}")

    # Split
    train_imgs, val_imgs = train_test_split(
        image_files, test_size=VAL_SIZE, random_state=RANDOM_STATE
    )
    print(f"Train: {len(train_imgs)} | Valid: {len(val_imgs)}")

    # Move validation files
    moved = 0
    for img_file in val_imgs:
        # Move image
        src_img = os.path.join(TRAIN_IMAGES, img_file)
        dst_img = os.path.join(VALID_IMAGES, img_file)
        shutil.move(src_img, dst_img)

        # Move corresponding label (same name, .txt extension)
        label_file = os.path.splitext(img_file)[0] + ".txt"
        src_label = os.path.join(TRAIN_LABELS, label_file)
        dst_label = os.path.join(VALID_LABELS, label_file)

        if os.path.exists(src_label):
            shutil.move(src_label, dst_label)
        else:
            print(f"WARNING: Label not found for {img_file}")

        moved += 1

    print(f"\nDone! Moved {moved} image+label pairs to valid/")
    print(f"  Train remaining: {len(os.listdir(TRAIN_IMAGES))} images")
    print(f"  Valid: {len(os.listdir(VALID_IMAGES))} images")


if __name__ == "__main__":
    main()
