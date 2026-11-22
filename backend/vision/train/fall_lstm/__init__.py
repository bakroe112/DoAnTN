"""Nhận diện ngã bằng YOLO Pose và LSTM.

Nên đọc theo thứ tự:
1. core/model.py: cấu trúc mạng LSTM một lớp.
2. training/preprocessing.py: đổi tọa độ 17 khớp thành đầu vào của mạng.
3. training/training.py: dự đoán, tính sai số rồi cập nhật trọng số.
4. inference/runtime.py: giữ 5 mẫu riêng cho mỗi người khi chạy camera.
5. inference/alerts.py: báo theo điểm model hoặc nghi ngã rồi bất động 5 giây.

scripts/automatic.py gọi các bước train theo thứ tự.
training/extract.py lấy khớp; core/data.py và training/prepare.py quản lý và chia dữ liệu.
training/calibration.py chọn ngưỡng trên validation; inference/evaluation.py đo kết quả test.
utils/demo.py và utils/showcase.py xuất video để xem. core/config.py đọc cấu hình.
"""
