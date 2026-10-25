# Hướng dẫn Train Fall Classifier

## Cấu trúc thư mục cần chuẩn bị

```
vision/train/
├── data/
│   ├── fall/         ← đặt video/ảnh người ĐANG NGÃ vào đây
│   └── normal/       ← đặt video/ảnh người BÌNH THƯỜNG vào đây
├── collect_keypoints.py
├── train_fall_classifier.py
└── README_HOWTO.md
```

## Bước 1: Chuẩn bị data

Tìm video té ngã, ví dụ:
- UR Fall Detection Dataset: http://fenix.ur.edu.pl/~mkepski/ds/uf.html
- Hoặc tự quay: 1 người giả ngã ~10 video, 1 người đi/đứng ~10 video
- Định dạng hỗ trợ: .mp4, .avi, .mov, .jpg, .png

Đặt vào đúng thư mục data/fall/ và data/normal/

## Bước 2: Extract keypoints

```bash
cd vision/train
python collect_keypoints.py
```

Output: `keypoints_dataset.csv` (~vài nghìn dòng tùy số video)

## Bước 3: Train classifier

```bash
python train_fall_classifier.py
```

Output:
- `model/classifier/fall_classifier.pkl`  ← model MLP
- `model/classifier/scaler.pkl`           ← normalizer
- `model/classifier/confusion_matrix.png` ← kết quả đánh giá
- `model/classifier/loss_curve.png`       ← đường loss

## Bước 4: Chạy thử với camera

```bash
cd vision/app/detector
python fall_detector.py
```

## Giải thích features (để báo cáo với hội đồng)

| Feature | Ý nghĩa |
|---|---|
| bbox_ratio | Tỉ lệ ngang/dọc bounding box — người ngã thường > 1.0 |
| shoulder_angle | Góc nghiêng 2 vai — người ngã vai nghiêng nhiều |
| hip_angle | Góc nghiêng 2 hông |
| head_hip_ratio | Vị trí đầu so với hông — ngã thì đầu gần bằng hông |
| torso_ratio | Tỉ lệ thân người — ngã thì thân nằm ngang |
| backbone_angle | Góc cột sống tổng quát |
| ankle_hip_dist | Khoảng cách mắt cá - hông |
| kp0_x ... kp16_y | 34 giá trị tọa độ 17 keypoints (normalized) |

Tổng cộng: **41 features** → đưa vào MLP 3 lớp ẩn (128→64→32)
