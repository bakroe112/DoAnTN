from ultralytics import YOLO

def main():
    model = YOLO("yolov8s.pt")

    results = model.train(
        data="fall_dataset/data.yaml",

        epochs=100,           # tăng từ 50 lên 100 để model học kỹ hơn
        patience=30,          # early stopping nếu val không cải thiện 30 epochs
        batch=16,             # giảm batch để GPU đỡ quá tải khi imgsz lớn
        imgsz=640,            # khớp với camera stream (640x480), tránh mismatch
        device=0,
        workers=0,

        # Augmentation — bật để tăng robustness với góc/ánh sáng khác nhau
        hsv_h=0.02,           # thay đổi色调s
        hsv_s=0.7,            # thay đổi saturation
        hsv_v=0.5,            # thay đổi brightness
        degrees=15.0,         # xoay ±15 độ, giúp model quen góc camera khác
        translate=0.15,       # dịch chuyển object trong frame
        scale=0.5,            # zoom in/out
        fliplr=0.5,           # lật ngang 50%
        mosaic=1.0,           # ghép 4 ảnh lại, tăng đa dạng context
        mixup=0.1,            # pha trộn 2 ảnh, giúp model ít overfit
        close_mosaic=15,      # tắt mosaic 15 epoch cuối để fine-tune

        project="model/",
        name="yolov8s_fall_fire",  # dataset giờ có 2 class: fire + fall
        save=True,
    )

    print(f"\nmAP50:    {results.results_dict['metrics/mAP50(B)']:.3f}")
    print(f"mAP50-95: {results.results_dict['metrics/mAP50-95(B)']:.3f}")

if __name__ == "__main__":
    main()
