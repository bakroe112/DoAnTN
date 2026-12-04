# Camera và nhận diện té ngã hoạt động như thế nào

Khi mở camera trên web, bạn có thể thấy hình ảnh trực tiếp, khung màu quanh một người và đôi khi có thêm cảnh báo kèm clip. Ba thứ đó đến từ ba việc khác nhau. go2rtc chuyển video tới trình duyệt, `vision` phân tích ảnh để tìm dấu hiệu té ngã, còn backend `cameras` quản lý kết nối và lưu sự kiện.

```mermaid
flowchart LR
    Camera[Camera hoặc điện thoại] --> Gateway[go2rtc]
    Gateway -->|WebRTC| Browser[Video trên trình duyệt]
    Gateway -->|RTSP| Worker[Backend đọc ảnh]
    Worker --> Vision[Vision phân tích tư thế]
    Vision --> Overlay[Khung màu trên web]
    Vision -->|Có cảnh báo mới| Event[Sự kiện trong Supabase]
    Worker --> Buffer[Ảnh gần đây trong bộ nhớ]
    Event --> Clip[Clip của sự kiện]
    Buffer --> Clip
```

## Phần 1 Nhận diện té ngã trong `vision`

Một ảnh chụp người đang ở thấp có thể là lúc họ ngồi xuống, cúi nhặt đồ hoặc vừa ngã. Vì thế, hệ thống xem **tư thế thay đổi thế nào qua nhiều ảnh liên tiếp**. Quy trình gồm lấy mẫu ảnh, tìm các điểm cơ thể, chấm điểm chuỗi và quyết định có phát cảnh báo hay không.

Các khối **mã giả** ghi lại thứ tự xử lý bằng tiếng Việt. Các khối **Python** trích phần tính toán chính từ code. Mỗi thuật toán có đầu vào, đầu ra và tên hàm để bạn mở đúng chỗ trong dự án.

Nếu bạn đang tìm phần **AI cho điểm té ngã**, đọc thuật toán **6**. Nếu bạn đang tìm phần **quyết định có báo hay không**, đọc thuật toán **8**. Điều kiện ít chuyển động trong thuật toán 8 dùng kết quả tính ở thuật toán **7**.

### Thuật toán 1 Lấy mẫu ảnh trực tiếp

**Trong code** mốc lấy ảnh do `FrameSampler.accept()` quyết định. `FallDetector.detect()` gọi hàm này trước khi đưa ảnh sang YOLO. [FrameSampler](./vision/train/fall_lstm/inference/runtime.py), [FallDetector](./vision/app/detector/fall_detector.py)

**Đầu vào** là thời điểm `t` của ảnh vừa đọc. **Đầu ra** là quyết định lấy hoặc bỏ ảnh.

```text
1. Kiểm tra t hợp lệ và lớn hơn thời điểm ảnh vừa đến trước đó.
2. Nếu đây là ảnh đầu tiên, lấy ảnh và đặt mốc kế tiếp = t + 0,2 giây.
3. Nếu t sớm hơn mốc kế tiếp quá 0,005 giây, bỏ ảnh.
4. Nếu đã tới mốc hoặc chỉ đến sớm trong mức cho phép, lấy ảnh.
5. Bỏ qua mốc vừa dùng và các mốc đã lỡ, rồi đặt mốc kế tiếp theo nhịp 0,2 giây.
```

`FallDetector.detect()` nhận một ảnh và thời điểm ảnh đến. `FrameSampler.accept()` chọn ảnh theo nhịp **5 mẫu mỗi giây**, tức khoảng **0,2 giây một mẫu**. Ví dụ, nếu ảnh đến đều, các mốc lấy mẫu có thể là `0,0 → 0,2 → 0,4 → 0,6 → 0,8 giây`. Năm ảnh này có bốn khoảng cách, nên ảnh đầu tới ảnh cuối cách nhau khoảng **0,8 giây**.

Với camera trực tiếp, `LatestCameraStream` ghi lại thời điểm máy đọc được ảnh và giữ một ảnh mới nhất. `FrameSampler` lấy ảnh đầu tiên làm mốc, rồi chờ đến mốc kế tiếp. Ví dụ, khi đang chờ mốc `0,2 giây`, ảnh ở `0,1 giây` sẽ bị bỏ qua. Ảnh ở `0,198 giây` được chọn nhờ khoảng cho phép sớm tối đa **5 mili giây** ở nhịp này. Nếu lần sau ảnh đến trễ và lỡ vài mốc, chương trình chỉ lấy một mẫu từ ảnh thật và chuyển sang mốc kế tiếp phù hợp.

### Thuật toán 2 YOLOv8 Pose và NMS tìm khung người trong một ảnh

**Trong code** `PoseTracker.track_batch()` gọi YOLO của Ultralytics để tìm người và điểm cơ thể. NMS nằm trong bước lọc kết quả của thư viện. [PoseTracker](./vision/train/fall_lstm/core/pose.py), [Tài liệu YOLOv8 của Ultralytics](https://docs.ultralytics.com/models/yolov8/), [Tài liệu NMS của Ultralytics](https://docs.ultralytics.com/reference/utils/nms/)

**Đầu vào** là ảnh đã chọn. **Đầu ra** là các khung người và 17 điểm cơ thể tương ứng.

```text
1. YOLO đọc ảnh và rút ra đặc trưng ở nhiều mức chi tiết.
2. Từ các đặc trưng, dự đoán khung người, điểm của khung và 17 điểm cơ thể.
3. Lọc các khung có điểm thấp theo ngưỡng cấu hình.
4. NMS xét khung từ điểm cao xuống thấp.
   Giữ khung đang xét và loại các khung điểm thấp hơn nếu IoU vượt ngưỡng.
5. Trả các khung đã giữ, kèm các điểm cơ thể của từng khung.
```

`PoseTracker` dùng mô hình có sẵn `yolov8s-pose.pt` theo cấu hình mẫu. Mạng đọc một ảnh, kết hợp đặc trưng ở nhiều mức chi tiết để nhận ra người ở các kích thước khác nhau, rồi dự đoán khung bao quanh người và **17 điểm trên cơ thể** như mũi, vai, hông, đầu gối và cổ chân. Mỗi điểm gồm vị trí ngang `x`, vị trí dọc `y` và độ tin cậy của vị trí đó. Vậy một ảnh của một người có `17 × 3 = 51` con số về tư thế. [PoseTracker](./vision/train/fall_lstm/core/pose.py), [Tài liệu YOLOv8 của Ultralytics](https://docs.ultralytics.com/models/yolov8/), [Bộ điểm cơ thể COCO](https://docs.ultralytics.com/datasets/pose/)

Một người có thể tạo ra nhiều khung gần như trùng nhau. Bước 4 lọc các khung đó bằng **IoU**, tức diện tích phần giao chia cho diện tích phần hợp của hai khung. Nếu hai khung đều có diện tích `100` và đè lên nhau `80`, phần hợp là `120` và IoU là `80/120 ≈ 0,67`. Với `pose.iou = 0,70` trong cấu hình mẫu, riêng phép so sánh này chưa làm loại khung điểm thấp hơn. [Cấu hình mẫu](./vision/train/fall_lstm/default_config.json)

### Thuật toán 3 ByteTrack gắn mã người qua nhiều ảnh

**Trong code** `PoseTracker.track_batch()` gọi `model.track(..., persist=True, tracker=...)` và truyền cấu hình `bytetrack.yaml`. Tùy chọn `persist=True` giữ trạng thái theo dõi giữa các ảnh. [Lệnh gọi tracker](./vision/train/fall_lstm/core/pose.py), [Bài báo ByteTrack](https://arxiv.org/abs/2110.06864)

**Đầu vào** là các khung do thuật toán 2 tìm thấy và lịch sử theo dõi. **Đầu ra** là khung người có mã `track_id` trong ảnh hiện tại.

```text
1. Dùng bộ lọc Kalman để ước lượng vị trí mới của các khung đã theo dõi.
2. So vị trí dự đoán với các khung điểm cao và ghép các cặp đủ khớp.
3. Với người đang theo dõi còn chưa ghép được, xét nhóm khung điểm thấp
   đã qua bộ lọc YOLO. Nếu đủ khớp, gắn tiếp mã cũ.
4. Khung điểm cao còn lại có thể tạo mã mới nếu đủ điều kiện.
5. Đánh dấu mất dấu cho người chưa ghép được và dọn mã đã mất quá lâu.
```

ByteTrack nhận các khung đã qua bộ lọc của YOLO và cố giữ một mã `track_id` cho cùng một người. Mỗi lượt nó dùng **bộ lọc Kalman** để ước lượng khung người sẽ nằm ở đâu dựa vào vị trí và chuyển động đã thấy. Sau đó nó ghép các khung dự đoán với các khung vừa phát hiện, dựa trên độ trùng khớp về vị trí. Nó ưu tiên nhóm khung điểm cao, rồi xét nhóm điểm thấp còn lại để tìm lại một số người đang theo dõi bị che khuất hoặc mờ. Ví dụ, người mang mã `4` đi qua sau ghế. Nếu khung vừa phát hiện đủ khớp với vị trí dự đoán, ByteTrack có thể tiếp tục giữ mã `4`.

### Thuật toán 4 Giữ cửa sổ năm mẫu riêng cho từng người

**Trong code** `TemporalFallMonitor.update()` nhận danh sách người ở mỗi mẫu và dùng `new_track()` để tạo lịch sử riêng khi gặp mã mới. [TemporalFallMonitor](./vision/train/fall_lstm/inference/runtime.py)

**Đầu vào** là thời điểm `t` và các bộ `(track_id, khung, điểm cơ thể)`. **Đầu ra** là điểm dự đoán và trạng thái cảnh báo cho mỗi người đang thấy.

```text
1. Nếu khoảng cách với mẫu trước vượt giới hạn, xóa cửa sổ hiện có
   và đặt lại phần bằng chứng còn đang thu thập của mỗi người.
2. Bỏ hồ sơ của người mất dấu lâu hơn giới hạn.
3. Với mỗi mã đang thấy, lấy lịch sử riêng. Xóa cửa sổ và đặt lại bằng chứng
   nếu riêng người này đã mất dấu quá lâu. Đo chuyển động từ mẫu cũ còn lại.
   Thêm mẫu mới, giữ tối đa năm mẫu. Nếu quá năm, bỏ mẫu cũ nhất.
4. Khi có năm mẫu và khoảng thời gian đầu–cuối đủ gần 0,8 giây,
   gọi bộ chuẩn hóa và LSTM. Nếu chuỗi chưa đủ điều kiện, điểm = None.
5. Đưa điểm và mức chuyển động của người đó sang bộ quyết định cảnh báo.
6. Với người còn trong hồ sơ nhưng vắng ở mẫu này, thêm một mẫu rỗng
   và đặt lại phần bằng chứng còn đang thu thập.
```

Ở bước 3, nếu người `4` có ảnh thứ sáu, cửa sổ của họ đổi từ `1–5` thành `2–6`. Người `7` có cửa sổ riêng. Theo cấu hình mẫu, bước 1 đặt lại cửa sổ nếu hai mẫu cách nhau trên **0,5 giây**, còn bước 2 bỏ hồ sơ người đã mất dấu trên **1 giây**. Mẫu rỗng ở bước 6 đánh dấu một lần thiếu quan sát. Bộ đếm ít chuyển động được đặt lại tại lần thiếu đó. [Cấu hình mẫu](./vision/train/fall_lstm/default_config.json)

### Thuật toán 5 Kiểm tra và chuẩn hóa điểm cơ thể

**Trong code** `normalize_sequence()` được dùng chung khi chuẩn bị dữ liệu học và khi `FallPredictor.predict()` chấm một nhóm tư thế mới. [Chuẩn hóa chuỗi](./vision/train/fall_lstm/training/preprocessing.py), [FallPredictor](./vision/train/fall_lstm/core/model.py)

**Đầu vào** là năm bộ điểm cơ thể và năm khung bao. **Đầu ra** là bảng `5 × 51` số hoặc `None` nếu chuỗi thiếu dữ liệu.

```text
1. Đánh dấu các điểm hợp lệ và đủ tin cậy trong mỗi ảnh.
2. Đánh dấu một ảnh đạt nếu khung hợp lệ và đủ số điểm đạt.
3. Trả None nếu ảnh đầu hoặc cuối không đạt, tỷ lệ ảnh đạt quá thấp,
   hoặc có quá nhiều ảnh liền nhau không đạt.
4. Với mỗi ảnh, tính tâm khung và cạnh dài nhất của khung.
5. Với mỗi điểm đủ tin cậy trên khung hợp lệ, trừ tọa độ tâm,
   chia cho cạnh dài nhất (tối thiểu 1), rồi giữ kèm độ tin cậy từ 0 đến 1.
   Các điểm còn lại giữ ba giá trị 0.
6. Trải 17 bộ ba thành một hàng 51 số và trả cả năm hàng.
```

`normalize_sequence()` kiểm tra xem từng ảnh có khung người hợp lệ và có đủ điểm cơ thể đáng tin cậy hay chưa. Theo cấu hình mẫu, một ảnh cần ít nhất **4 điểm** có độ tin cậy từ **0,25**. Trong chuỗi năm ảnh, ảnh đầu và cuối phải đạt, ít nhất **3 trên 5 ảnh** phải đạt và chỉ được thiếu tối đa **một ảnh liên tiếp**. Chuỗi không đạt sẽ cho kết quả `None`, nghĩa là chưa có điểm để đánh giá đoạn đó.

Với mỗi ảnh, chương trình lấy **tâm khung người làm mốc** rồi chia độ lệch theo từng trục cho **cạnh dài nhất của khung**. Ví dụ, nếu tâm khung là `(50, 40)`, cạnh dài nhất là `100` pixel và cổ tay ở `(70, 30)`, tọa độ ngang mới là `0,20` và tọa độ dọc mới là `−0,10`. Số âm theo trục dọc cho biết điểm ở phía trên tâm. Độ tin cậy của điểm vẫn đi cùng hai tọa độ. Khi người tiến gần camera, độ lớn tính bằng pixel có thể tăng, còn tỷ lệ theo khung người giúp hai tư thế dễ so sánh hơn. Điểm khớp thiếu hoặc có độ tin cậy thấp được biểu diễn bằng bộ ba số `0`. Cuối bước này mô hình nhận một bảng **5 hàng × 51 số** cho mỗi người. [Chuẩn hóa chuỗi](./vision/train/fall_lstm/training/preprocessing.py), [Cấu hình mẫu](./vision/train/fall_lstm/default_config.json)

### Thuật toán 6 LSTM và softmax chấm điểm té ngã

**Trong code** `FallLSTM.forward()` tạo hai điểm nội bộ. `FallPredictor.predict_features()` đổi chúng bằng softmax và lấy cột `Fall`. [FallLSTM và FallPredictor](./vision/train/fall_lstm/core/model.py)

**Đầu vào** là bảng đã chuẩn hóa ở thuật toán 5. **Đầu ra** là điểm `Fall` từ `0` đến `1`.

```python
# FallLSTM.forward, sau khi kiểm tra đầu vào
_, (hidden, _) = self.lstm(sequences)
return self.classifier(hidden[-1])

# FallPredictor.predict_features, sau khi chuẩn bị tensor đầu vào
scores = self.model(tensor)
probabilities = torch.softmax(scores, dim=1)
return float(probabilities[0, 1].item())
```

`self.lstm(...)` đọc năm dòng từ cũ tới mới. Ở mỗi dòng, phép tính LSTM có thể viết thành mã giả sau. [Cách tính của LSTM trong PyTorch](https://docs.pytorch.org/docs/stable/generated/torch.nn.LSTM.html)

```text
1. Từ tư thế hiện tại và trạng thái trước đó, tính các cổng và nội dung mới.
2. Bộ nhớ mới = cổng quên × bộ nhớ cũ + cổng vào × nội dung mới.
3. Trạng thái đầu ra = cổng ra × tanh(bộ nhớ mới).
4. Chuyển bộ nhớ và trạng thái đầu ra sang lượt đọc ảnh kế tiếp.
```

**LSTM** đọc lần lượt năm hàng, mỗi hàng là tư thế của một người trong một ảnh. Ở từng bước, nó dùng tư thế hiện tại và thông tin đã ghi nhớ để tính ba việc. Nó quyết định giữ bao nhiêu thông tin cũ, ghi thêm bao nhiêu thông tin mới và đưa phần nào của bộ nhớ ra để bước sau sử dụng. Các phép tính này gọi là **cổng quên, cổng vào và cổng ra**. Trọng số học từ video quyết định các cổng mở ở mức nào. [Cách tính của LSTM trong PyTorch](https://docs.pytorch.org/docs/stable/generated/torch.nn.LSTM.html)

Trong dự án này, LSTM có **một lớp**, trạng thái ở mỗi bước gồm **64 số**, và mỗi lần chấm bắt đầu với bộ nhớ mới cho chuỗi năm ảnh đó. Chương trình lấy trạng thái cuối để tính hai điểm `No_Fall` và `Fall`. Hàm `softmax` đưa hai điểm về khoảng từ `0` đến `1` với tổng bằng `1`. Ví dụ, nếu hai điểm nội bộ lần lượt là `0` và `1,4`, điểm `Fall` sau khi đổi xấp xỉ `0,80`. [FallLSTM và FallPredictor](./vision/train/fall_lstm/core/model.py)

Ví dụ, hai chuỗi cùng kết thúc ở tư thế thấp. Chuỗi thứ nhất cho thấy vai và hông hạ từ từ về ghế, còn chuỗi thứ hai cho thấy tư thế đổi nhanh rồi cơ thể nằm ngang. LSTM có thể cho hai điểm khác nhau vì thứ tự và cách các điểm thay đổi khác nhau. Điểm `0,8` thể hiện mức nghi ngã theo dự đoán của mô hình. Độ chính xác của hệ thống ngoài thực tế cần được đo trên nhiều tình huống. [FallLSTM và FallPredictor](./vision/train/fall_lstm/core/model.py)

### Thuật toán 7 Đo mức chuyển động từ các điểm cơ thể

**Trong code** `TemporalFallMonitor.update()` tạo tư thế tham chiếu và gọi `motion_speed()`. [Tạo tham chiếu và đo chuyển động](./vision/train/fall_lstm/inference/runtime.py)

**Đầu vào** là các điểm hiện tại, các mẫu gần đây và kích thước khung. **Đầu ra** là điểm chuyển động hoặc `None` khi thiếu dữ liệu để đo.

```text
1. Với từng điểm cơ thể, lấy trung vị từ các mẫu cũ làm vị trí tham chiếu.
   Giới hạn độ tin cậy tham chiếu theo độ tin cậy ở mẫu cũ gần nhất.
2. Giữ các điểm đủ tin cậy ở cả tư thế tham chiếu và tư thế hiện tại.
   Nếu còn dưới bốn điểm, thời gian không hợp lệ hoặc khung lỗi, trả None.
3. Tính khoảng dịch chuyển của từng điểm giữ lại, rồi lấy trung vị.
4. Chia trung vị cho đường chéo khung hiện tại (tối thiểu 1),
   rồi chia cho khoảng thời gian từ mốc trung vị của các mẫu cũ đến hiện tại.
```

Ví dụ ở bước 3, năm điểm dịch chuyển `1, 2, 3, 4, 40` pixel thì giá trị ở giữa là `3`. Nếu đường chéo khung dài `200` pixel và thời gian là `0,5 giây`, bước 4 cho `3 ÷ 200 ÷ 0,5 = 0,03`. Theo ngưỡng mẫu `0,04`, `0,03` được tính là ít chuyển động. Chia theo kích thước người giúp so sánh người đứng gần và xa camera. [Cấu hình mẫu](./vision/train/fall_lstm/default_config.json)

### Thuật toán 8 AlertGate quyết định phát cảnh báo

**Trong code** mỗi người có một `AlertGate`. Hàm `update()` nhận điểm từ thuật toán 6 và mức chuyển động từ thuật toán 7. [AlertGate](./vision/train/fall_lstm/inference/alerts.py)

**Đầu vào** là thời điểm mẫu, điểm `Fall`, điểm chuyển động và các bộ đếm trước đó. **Đầu ra** là trạng thái theo dõi, nghi ngờ hoặc đã xác nhận, kèm tín hiệu `alert` nếu có cảnh báo mới.

```text
1. So điểm Fall với ngưỡng xác nhận và ngưỡng nghi ngờ.
   Ngưỡng nghi ngờ = ngưỡng xác nhận × tỷ lệ nghi ngờ.
2. Nếu đang xác nhận, giữ trạng thái cho đến khi điểm ở dưới ngưỡng
   nghi ngờ ít nhất 2 giây và có chuyển động liên tục ít nhất 1 giây.
3. Đếm số điểm liên tiếp đạt ngưỡng nghi ngờ. Khi đủ ba điểm,
   ghi hoặc làm mới mốc nghi ngờ. Xóa bằng chứng nếu quá hạn.
4. Trong lúc còn nghi ngờ, bắt đầu tính thời gian khi đo được ít chuyển động.
   Nếu cử động vượt ngưỡng hoặc thiếu số đo, đặt lại mốc tính thời gian.
5. Xác nhận nếu điểm đạt ngưỡng cao hoặc thời gian ít chuyển động đủ 5 giây.
6. Khi vừa xác nhận, bật alert nếu đã qua thời gian chờ từ lần báo trước.
   Trường hợp còn lại trả trạng thái nghi ngờ, theo dõi hoặc thiếu dữ liệu.
```

Đây là đoạn Python thực hiện bước 5–6, sau khi hàm đã tính `high` và `still_confirmed`.

```python
if high or still_confirmed:
    self.confirmed = True
    self.reason = "model_confirmed" if high else "model_then_immobile"
    alert = timestamp - self.last_alert >= cfg["cooldown_seconds"]
    if alert:
        self.last_alert = timestamp
    return GateResult(True, alert, reason=self.reason)
```

`high` là trường hợp điểm AI đạt ngưỡng cao. `still_confirmed` là trường hợp đã nghi ngờ và đo được ít chuyển động đủ lâu. Điều kiện `or` cho phép một trong hai nhánh xác nhận. Biến `alert` chỉ bật nếu đã qua thời gian chờ và khi bật thì `last_alert` được cập nhật.

`AlertGate.update()` giữ trạng thái riêng cho từng `track_id`. Nó dùng **ngưỡng xác nhận** lưu trong file mô hình `best.pt`. **Ngưỡng nghi ngờ** bằng ngưỡng xác nhận nhân với một tỷ lệ trong cấu hình của mô hình. Ví dụ, nếu hai số này là `0,80` và `0,60` thì ngưỡng nghi ngờ là `0,48`. Các điểm dưới đây dùng ngưỡng giả định đó để dễ theo dõi.

| Tình huống | Cách chương trình xử lý |
| --- | --- |
| Một chuỗi đạt `0,85` | Điểm vượt ngưỡng xác nhận `0,80`. Chương trình xác nhận ngay khi có kết quả của chuỗi này. Trong code, lý do là `model_confirmed`. |
| Ba kết quả liên tiếp là `0,51`, `0,55`, `0,53` | Cả ba vượt `0,48` và đều dưới `0,80`. Sau kết quả thứ ba, chương trình chuyển sang nghi ngờ và theo dõi mức chuyển động. Khi đo được người ít chuyển động liên tục đủ **5 giây** trong thời gian nghi ngờ còn hiệu lực, chương trình xác nhận với lý do `model_then_immobile`. |
| Người đang nằm yên và các điểm dự đoán đều thấp | Chương trình tiếp tục theo dõi. Việc bắt đầu đếm 5 giây cần có dấu hiệu nghi ngờ từ mô hình trước đó. |
| Người bị che khuất trong lúc đang đếm | Khi mất dấu hoặc không đo được mức chuyển động, bộ đếm thời gian ít chuyển động dừng và mất phần thời gian đã tích lũy. |

Nếu người cử động vượt ngưỡng, bộ đếm 5 giây bắt đầu lại khi họ ít chuyển động trở lại và dấu hiệu nghi ngờ vẫn còn hiệu lực. Theo cấu hình mẫu, dấu hiệu đó được giữ **10 giây** và được gia hạn khi tiếp tục có kết quả nghi ngờ đủ điều kiện. [Bộ quyết định cảnh báo](./vision/train/fall_lstm/inference/alerts.py), [Đo chuyển động](./vision/train/fall_lstm/inference/runtime.py)

Sau khi xác nhận, `is_fall` có thể vẫn là `true` ở các mẫu tiếp theo để giao diện giữ khung đỏ. `alert` chỉ bật ở lần phát cảnh báo mới. Với cùng mã theo dõi, trạng thái xác nhận được bỏ khi điểm xuống dưới ngưỡng nghi ngờ ít nhất **2 giây** và có chuyển động liên tục ít nhất **1 giây**. Hai lần phát cảnh báo của cùng mã còn phải cách nhau theo thời gian chờ trong cấu hình, mặc định **10 giây**. [Bộ quyết định cảnh báo](./vision/train/fall_lstm/inference/alerts.py)

### Các thuật toán dùng để huấn luyện và đánh giá

Quy trình dùng video đã có nhãn để dạy LSTM trước khi đưa mô hình vào camera. Khi chạy nhận diện trực tiếp, `FallPredictor` nạp file `best.pt` đã được tạo từ quy trình này. [Thứ tự các bước trong `automatic.py`](./vision/train/fall_lstm/scripts/automatic.py)

#### Thuật toán 9 Lấy mẫu video đã quay và trích điểm cơ thể

**Trong code** `iter_video_samples()` chọn ảnh theo thời gian của tệp. `extract_dataset()` gọi YOLO và ByteTrack, rồi lưu kết quả cho các bước sau. [Lấy mẫu video](./vision/train/fall_lstm/core/pose.py), [Trích điểm](./vision/train/fall_lstm/training/extract.py)

**Đầu vào** là một tệp video đã quay và nhịp lấy mẫu. **Đầu ra** là dữ liệu `.npz` chứa các mốc lấy mẫu và các điểm cơ thể tìm được tại từng mốc.

```text
1. Đọc FPS nguồn. Báo lỗi nếu FPS nguồn không hợp lệ hoặc thấp hơn mức cần lấy.
2. Bắt đầu với ảnh số 0 và mốc lấy mẫu 0 giây.
3. Lần lượt đọc vị trí ảnh. Tính thời gian ảnh = số thứ tự ảnh ÷ FPS nguồn.
4. Nếu ảnh đã đến mốc lấy mẫu, lấy ảnh, gắn mốc của lưới lấy mẫu
   và tăng mốc lên 0,2 giây. Giữ cả mốc mà YOLO không thấy người.
5. Đưa các ảnh đã lấy qua thuật toán 2–3 theo đúng thứ tự.
   Lưu mốc, mã người, khung và 17 điểm của từng người vào tệp dữ liệu.
```

Ở bước `extract`, chương trình lấy nhãn từ thư mục `Fall` hoặc `No_Fall`. Mỗi video được lấy mẫu ở các mốc cách nhau `0,2 giây` trên dòng thời gian video. YOLO và ByteTrack tạo khung người, mã theo dõi và tọa độ điểm cơ thể. Kết quả được lưu vào file `.npz` để các bước sau đọc lại mà không phải chạy YOLO lại mỗi lần. Nếu thông tin về video hoặc cấu hình trích điểm thay đổi, bước trích sẽ làm lại dữ liệu lưu sẵn tương ứng.

#### Thuật toán 10 Cắt chuỗi tư thế thành các đoạn chồng nhau

**Trong code** `prepare()` gọi `pose_windows()` để lấy các đoạn dùng được của mỗi video. [Hàm pose_windows](./vision/train/fall_lstm/training/preprocessing.py), [Hàm prepare](./vision/train/fall_lstm/training/prepare.py)

**Đầu vào** là các mốc lấy mẫu và kết quả trích ở thuật toán 9. **Đầu ra** là danh sách đoạn đã chuẩn hóa, mã người và vị trí bắt đầu của từng đoạn.

```text
1. Tạo một dòng thời gian cho mỗi mã người theo các mốc video.
2. Đặt khung và điểm cơ thể vào các mốc tương ứng. Ô thiếu giữ số 0.
3. Từ đầu dòng thời gian, lấy năm mẫu liên tiếp, rồi trượt theo cấu hình
   (mặc định một mẫu). Xét thêm đoạn cuối nếu bước trượt đã bỏ qua nó.
4. Áp dụng thuật toán 5 cho mỗi đoạn và giữ lại đoạn hợp lệ.
```

Ở bước 3, bảy ảnh `1–7` tạo được ba đoạn `1–5`, `2–6`, `3–7`. Hai đoạn đầu cùng dùng các ảnh `2–5`, nên video ngắn vẫn có thể cung cấp nhiều ví dụ liền nhau cho mô hình. Video quá ngắn hoặc chỉ tạo được các đoạn không đạt yêu cầu sẽ được ghi vào báo cáo loại trừ.

#### Thuật toán 11 Union-Find gom video và chia tập dữ liệu

**Trong code** `prepare()` gọi `group_components()` để gộp nhóm và `split_videos()` để chia toàn bộ nhóm vào các tập. [Hàm gom và chia tập](./vision/train/fall_lstm/core/data.py), [Hàm lọc bản sao](./vision/train/fall_lstm/training/prepare.py)

**Đầu vào** là danh sách video, nhãn, nhóm nguồn và dấu vân tay của tệp. **Đầu ra** là ba danh sách video `train`, `val` và `test`.

```text
1. Tính dấu vân tay SHA-256 cho từng tệp và tìm nhóm từ tên hoặc ngày quay.
2. Ban đầu mỗi video tự làm đại diện. Khi hai video có điểm chung,
   tìm đại diện của mỗi bên và nối hai nhóm dưới một đại diện.
3. Giữ lại một bản nếu cùng nội dung và cùng nhãn.
   Nếu cùng nội dung có hai nhãn trái nhau, loại các bản đó.
4. Thử nhiều thứ tự xếp nhóm. Xét nhóm lớn trước và mỗi lần đặt cả nhóm
   vào vị trí giúp số video theo từng nhãn gần mục tiêu nhất.
5. Chọn lần chia tốt nhất, với điều kiện mỗi tập có cả Fall và No_Fall.
```

Chương trình tính **SHA-256**, một dấu vân tay của nội dung tệp, để tìm các bản sao giống hệt. Các bản sao cùng nhãn giữ lại một bản. Nếu cùng một nội dung nằm trong cả `Fall` và `No_Fall`, chương trình loại các bản đó vì nhãn mâu thuẫn. Tên tập quay hoặc ngày quay giúp gom các video có khả năng liên quan.

`group_components()` dùng thuật toán **tìm và gộp nhóm**, còn gọi là *Union-Find*. Ban đầu mỗi video là một nhóm. Nếu A cùng mã cảnh quay với B và B trùng nội dung với C, chương trình gộp cả A, B và C trước khi bỏ bản sao. `split_videos()` thử nhiều cách đặt nguyên nhóm vào các tập và chọn cách vừa gần tỷ lệ **70% học, 15% chọn cấu hình, 15% kiểm tra cuối**, vừa có đủ hai loại video trong mỗi tập. Các nhóm dựa trên tên tệp và bản sao giúp hạn chế video liên quan lọt sang nhiều tập. Cùng một người vẫn có thể xuất hiện ở nhiều tập nếu dữ liệu thiếu thông tin danh tính. [Gom và chia nhóm](./vision/train/fall_lstm/core/data.py), [Lọc bản sao và nhãn mâu thuẫn](./vision/train/fall_lstm/training/prepare.py)

#### Thuật toán 12 Lật ngang chuỗi để tạo thêm dữ liệu học

**Trong code** `train()` gọi `flip_windows()` trên các đoạn của tập `train`. [Hàm flip_windows](./vision/train/fall_lstm/training/preprocessing.py)

**Đầu vào** là một nhóm đoạn đã chuẩn hóa. **Đầu ra** là nhóm đoạn sau khi lật ngẫu nhiên một phần.

```text
1. Chọn từng đoạn để lật theo xác suất trong cấu hình.
2. Với toàn bộ năm ảnh của đoạn được chọn, đổi chỗ các khớp trái và phải.
3. Đổi dấu tọa độ ngang x của toàn bộ các điểm trong đoạn.
4. Giữ thứ tự ảnh, tọa độ dọc, độ tin cậy của từng điểm và nhãn video.
```

Tọa độ ngang đã tính từ tâm khung ở thuật toán 5, nên đổi dấu `x` là lật qua trục giữa người. Cổ tay trái ở `x = −0,20` sẽ chuyển sang ô cổ tay phải với `x = 0,20`. Lật cả đoạn khiến chuyển động vẫn liền mạch. Cấu hình mẫu chọn mỗi đoạn với xác suất `0,50`. [Cấu hình mẫu](./vision/train/fall_lstm/default_config.json)

#### Thuật toán 13 MIL lấy đoạn có dấu hiệu mạnh nhất của video

**Trong code** `bag_logits()` lấy chênh lệch điểm của mỗi đoạn rồi tìm giá trị lớn nhất trong từng video. [Hàm bag_logits](./vision/train/fall_lstm/training/training.py)

**Đầu vào** là các đoạn và vị trí phân cách từng video trong danh sách. **Đầu ra** là hai điểm nội bộ đại diện cho mỗi video.

```python
logits = model(features)
margins = logits[:, 1] - logits[:, 0]
video_scores = []
for start, end in zip(offsets[:-1], offsets[1:]):
    video_scores.append(margins[start:end].max())
maxima = torch.stack(video_scores)
return torch.stack((torch.zeros_like(maxima), maxima), dim=1)
```

`model(features)` chấm hai điểm cho mỗi đoạn. `margins` lấy điểm `Fall` trừ điểm `No_Fall`. Đoạn có chênh lệch lớn nhất cũng có điểm `Fall` lớn nhất sau softmax. `offsets` đánh dấu mỗi video bắt đầu và kết thúc ở đâu, để `max()` chỉ xét các đoạn cùng video.

**MIL** là cách học khi chỉ có một nhãn cho cả nhóm đoạn. Giả sử một video mang nhãn `Fall` có ba đoạn với điểm LSTM lần lượt là `0,10`, `0,82`, `0,25`. Hệ thống dùng đoạn mạnh nhất, tương ứng với điểm `0,82`, để đại diện cho video khi so với nhãn thật. Nhờ vậy, mô hình có thể học từ đoạn chứa cú ngã dù trong cùng video người đó còn đi lại bình thường. Trong code, `bag_logits()` tìm đoạn có chênh lệch lớn nhất giữa điểm nội bộ `Fall` và `No_Fall`. Các đoạn của nhiều người trong cùng video cũng được xét trong nhóm đó. [Thuật toán `bag_logits`](./vision/train/fall_lstm/training/training.py)

#### Thuật toán 14 Huấn luyện LSTM và chọn lượt học tốt nhất

**Trong code** `train()` chạy vòng lặp học, còn `select_threshold()` tìm ngưỡng cho điểm video trên tập `val` sau mỗi lượt học. [Hàm train và select_threshold](./vision/train/fall_lstm/training/training.py)

**Đầu vào** là hai tập `train` và `val`, nhãn video và cấu hình học. **Đầu ra** là mô hình đã học với ngưỡng theo điểm video ở lượt có F2 tốt nhất.

```text
1. Tạo LSTM và bộ tối ưu Adam.
2. Với mỗi lượt qua tập train, xáo thứ tự video rồi chia thành các nhóm nhỏ.
3. Với mỗi nhóm, lật một số đoạn (thuật toán 12) và chấm video (thuật toán 13).
4. So kết quả với nhãn thật bằng CrossEntropyLoss. Tính ảnh hưởng của từng
   trọng số lên sai số, giới hạn độ lớn tín hiệu rồi cho Adam cập nhật.
5. Sau mỗi lượt, thử nhiều ngưỡng điểm video trên val và lấy ngưỡng có F2 tốt nhất.
6. Nếu F2 tốt hơn các lượt trước, lưu best.pt. Nếu F2 không cải thiện
   trong số lượt cho phép hoặc đã hết số lượt học, dừng.
```

Ở bước 4, dự đoán `Fall = 0,20` bị phạt nặng hơn `Fall = 0,80` khi nhãn thật là `Fall`. `loss.backward()` tính mỗi trọng số góp phần thế nào vào sai số. Adam dựa trên hướng và độ lớn của các tín hiệu gần đây để chỉnh kích thước bước thay đổi cho từng trọng số. Ở bước 6, cấu hình mẫu cho phép tối đa **30 lượt** và dừng sớm sau **5 lượt liên tiếp** không cải thiện F2. [Cấu hình mẫu](./vision/train/fall_lstm/default_config.json)

#### Thuật toán 15 Hiệu chỉnh ngưỡng bằng cách chạy lại cảnh báo

**Trong code** `calibrate()` tính dòng thời gian một lần với `score_timeline()` rồi thử các bộ ngưỡng bằng `alerts_for_timeline()`. [Hàm hiệu chỉnh](./vision/train/fall_lstm/training/calibration.py)

**Đầu vào** là `best.pt` và video tập `val`. **Đầu ra** là bộ ngưỡng được lưu cùng mô hình để camera sử dụng.

```text
1. Chạy từng video val để lấy thời điểm từng mẫu, mã người, điểm Fall và điểm chuyển động.
2. Tạo mọi bộ ngưỡng từ ba danh sách ứng viên.
   Ngưỡng cao 0,10 đến 0,95, cách nhau 0,05.
   Tỷ lệ nghi ngờ 0,4 | 0,6 | 0,8.
   Ngưỡng chuyển động 0,02 | 0,04 | 0,08.
3. Với mỗi bộ, chạy lại AlertGate trên các kết quả đã tính.
   Một video được dự đoán là Fall nếu có ít nhất một cảnh báo.
4. Xếp hạng theo việc đạt mức báo nhầm cho phép, rồi F2, recall,
   precision và ngưỡng cao. Lưu bộ đứng đầu vào best.pt.
```

Trong lúc học, `select_threshold()` thử ngưỡng trên **điểm của cả video** để chọn lần học tốt nhất. Sau đó, `calibrate()` chạy lại **dòng thời gian** của mỗi video trong tập chọn cấu hình. Nó tính trước điểm LSTM và mức chuyển động tại từng mẫu rồi thử các bộ ngưỡng trên những kết quả đã tính. Mỗi bộ gồm ngưỡng xác nhận nhanh, tỷ lệ để tính ngưỡng nghi ngờ và ngưỡng phân biệt cử động với ít chuyển động. Với mỗi bộ, chương trình kiểm tra video nào có ít nhất một cảnh báo.

Thuật toán ưu tiên các bộ có tỷ lệ báo nhầm trên video không ngã nằm trong mức cho phép, mặc định **5%**, rồi so điểm **F2**. Nếu mọi bộ đều vượt mức báo nhầm cho phép, chương trình vẫn chọn bộ tốt nhất theo tiêu chí còn lại và ghi kết quả đó trong báo cáo. Bộ ngưỡng đã chọn được lưu vào `best.pt`. Khi chạy camera, giá trị có hiệu lực được đọc từ file mô hình này. [Chọn ngưỡng theo điểm video](./vision/train/fall_lstm/training/training.py), [Hiệu chỉnh cảnh báo](./vision/train/fall_lstm/training/calibration.py), [Cách nạp cấu hình](./vision/train/fall_lstm/core/config.py)

#### Thuật toán 16 Đánh giá trên tập kiểm tra cuối

**Trong code** `evaluate()` chấm điểm video bằng mô hình đã lưu rồi dùng `run_replay()` để chạy lại cảnh báo. Cả hai cách đều gọi `binary_metrics()` để tính chỉ số. [Hàm đánh giá](./vision/train/fall_lstm/inference/evaluation.py), [Hàm tính chỉ số](./vision/train/fall_lstm/training/training.py)

**Đầu vào** là `best.pt`, ngưỡng đã lưu và tập `test`. **Đầu ra** là báo cáo dự đoán và báo cáo cảnh báo theo video.

```text
1. Với mỗi video test, lấy điểm đoạn cao nhất theo thuật toán 13.
   Gán Fall nếu điểm đạt ngưỡng đã lưu.
2. Chạy lại từng mẫu theo thời gian với thuật toán 4–8.
   Gán Fall ở báo cáo cảnh báo nếu video có ít nhất một cảnh báo.
3. Với mỗi báo cáo, so dự đoán với nhãn thật và đếm bốn trường hợp.
   TP = ngã và báo đúng. FP = không ngã nhưng báo nhầm.
   FN = ngã nhưng bỏ sót. TN = không ngã và không báo.
4. Tính Precision = TP / (TP + FP) và Recall = TP / (TP + FN).
   Tỷ lệ báo nhầm = FP / (FP + TN).
   F1 = 2 × Precision × Recall / (Precision + Recall).
   F2 = 5 × Precision × Recall / (4 × Precision + Recall).
```

`evaluate()` dùng tập `test` sau khi ngưỡng đã được chọn. Báo cáo có hai kết quả ở cấp video. Một kết quả hỏi **điểm đoạn cao nhất có vượt ngưỡng không**. Kết quả còn lại hỏi **khi chạy lại theo thời gian, video có phát ít nhất một cảnh báo không**. Cách thứ hai bao gồm cả quy tắc chờ 5 giây và mất dấu. Một video kết thúc sớm có thể dừng trước khi bộ đếm đủ thời gian xác nhận.

Ví dụ giả định có **10 video ngã** và **20 video không ngã**. Nếu hệ thống phát hiện đúng 8 video ngã và báo nhầm 3 video không ngã, ta đọc các số như sau.

| Chỉ số | Cách đọc ví dụ |
| --- | --- |
| **Precision** | Trong 11 video bị báo ngã, 8 video thật sự có ngã. `8/11 ≈ 73%`. |
| **Recall** | Trong 10 video thật sự có ngã, phát hiện được 8 và bỏ sót 2. `8/10 = 80%`. |
| **Tỷ lệ báo nhầm** | Trong 20 video không ngã, có 3 video bị báo. `3/20 = 15%`. |
| **F1 và F2** | Hai điểm tổng hợp từ precision và recall. F1 cân bằng hai chỉ số. F2 đặt nặng recall hơn vì quy trình ưu tiên giảm bỏ sót. Ví dụ này có F1 khoảng `0,76` và F2 khoảng `0,78`. |

Các số trong bảng minh họa cách đọc báo cáo. Chỉ số của dự án được tính trên các video kiểm tra đủ dữ liệu theo tiêu chí đã nêu ở bước chuẩn bị. [Cách đếm đúng, sai và bỏ sót](./vision/train/fall_lstm/training/training.py), [Đánh giá bằng phát lại](./vision/train/fall_lstm/inference/evaluation.py)

## Phần 2 Quản lý camera trong backend

### Khi thêm, thử hoặc bật một camera

1. **Nhận thông tin.** Giao diện gửi tên, địa chỉ và thông tin đăng nhập camera nếu cần. `models.py` kiểm tra dữ liệu đầu vào. `router.py` nhận yêu cầu, còn `store.py` kiểm tra phiên đăng nhập và quyền trong nhóm. Thành viên đang hoạt động có thể xem camera và sự kiện của nhóm. Chủ nhóm đang hoạt động có quyền thêm, sửa, thử nguồn và xóa camera.
2. **Xử lý địa chỉ nguồn.** `source_url()` ghép địa chỉ, cổng, đường dẫn và thông tin đăng nhập thành một URL. Nó yêu cầu địa chỉ IP thuộc mạng camera đã được phép. Khi lưu, backend mã hóa URL bằng `CAMERA_SOURCE_KEY` vì URL có thể chứa mật khẩu.
3. **Thử xem nguồn có hình.** Với nút kiểm tra kết nối, `CameraBridge.test()` đăng ký một luồng tạm trong go2rtc, thử đọc một ảnh JPEG thật rồi dọn luồng tạm. Bước đọc ảnh giúp phát hiện trường hợp nguồn kết nối được nhưng chưa giải mã được hình.
4. **Đồng bộ danh sách đang chạy.** `CameraManager.watch()` gọi `reconcile()` rồi đợi **5 giây** mới lặp. `reconcile()` đọc các camera đang bật, so danh sách đó với các worker đang chạy và các luồng go2rtc. Nó dừng worker cũ khi camera bị tắt, cấu hình thay đổi hoặc luồng gốc biến mất. Sau đó, nó giải mã URL của camera cần chạy, đăng ký luồng qua go2rtc và tạo worker cho camera đó. Nếu nguồn đã có video H.264, luồng gốc được dùng. Với nguồn cần chuyển định dạng, go2rtc dùng FFmpeg để tạo luồng H.264.

[API camera](./app/cameras/api/router.py), [Xử lý nguồn](./app/cameras/stream/sources.py), [Kết nối go2rtc](./app/cameras/stream/bridge.py), [Quản lý worker](./app/cameras/runtime/manager.py)

#### Thuật toán camera A Kiểm tra và ghép địa chỉ nguồn

**Trong code** `source_url()` kiểm tra và ghép địa chỉ, còn `encrypt_source()` mã hóa địa chỉ khi lưu cấu hình. [Ghép địa chỉ](./app/cameras/stream/sources.py), [Mã hóa khi lưu](./app/cameras/api/router.py)

**Đầu vào** là loại nguồn, địa chỉ, các trường tùy chọn và danh sách mạng cho phép. **Đầu ra** là URL nguồn hoặc lỗi dữ liệu đầu vào.

```text
1. Nếu địa chỉ chưa ghi giao thức, thêm giao thức theo loại nguồn.
2. Tách giao thức, địa chỉ máy, cổng, đường dẫn và thông tin đăng nhập.
3. Kiểm tra địa chỉ máy là IP hợp lệ và thuộc mạng được phép.
4. Ghép URL, ưu tiên các giá trị cổng, đường dẫn hoặc tài khoản được nhập riêng.
5. Trả URL để thử luồng hoặc để mã hóa rồi lưu vào cấu hình.
```

Ví dụ, người dùng nhập địa chỉ và cổng trong hai ô riêng. Bước 4 ghép chúng về một URL hoàn chỉnh cho go2rtc. Quyền quản lý camera được kiểm tra ở API trước bước này.

#### Thuật toán camera B Đồng bộ camera đang bật với worker đang chạy

**Trong code** `CameraManager.watch()` lặp lại `reconcile()`. `CameraBridge.prepare()` chuẩn bị luồng cho worker mới. [Đồng bộ worker](./app/cameras/runtime/manager.py), [Chuẩn bị luồng](./app/cameras/stream/bridge.py)

**Đầu vào** là danh sách camera bật trong cơ sở dữ liệu, các luồng go2rtc và các worker đang chạy. **Đầu ra** là danh sách worker và luồng đang được sử dụng.

```text
1. Đọc các camera đang bật và danh sách luồng hiện có trong go2rtc.
2. Với mỗi worker đang chạy, kiểm tra camera còn bật, cấu hình còn đúng
   và luồng gốc còn tồn tại. Nếu một điều kiện sai, dừng worker cũ,
   chờ việc AI đang chạy xong rồi gỡ luồng và phiên bản đã lưu.
3. Với mỗi camera còn thiếu worker, giải mã URL và đăng ký luồng gốc.
4. Nếu nguồn cần đổi định dạng, tạo luồng H.264 bằng FFmpeg.
5. Tạo worker đọc luồng qua RTSP và nhớ phiên bản cấu hình hiện tại.
```

Ví dụ, khi chủ nhóm đổi địa chỉ camera, `updated_at` thay đổi. Bước 2 nhận ra worker cũ đang dùng cấu hình trước đó. Bước 3–5 tạo worker dùng địa chỉ mới ở cùng lượt đồng bộ.

### Khi đang xem hình hoặc nhận diện

Từ go2rtc, video đi theo hai đường. **WebRTC** đưa video đến trình duyệt để người dùng xem. FastAPI kiểm tra quyền và chuyển thông tin bắt tay kết nối giữa trình duyệt và go2rtc. **RTSP** đưa video từ go2rtc đến `CameraWorker` để backend đọc từng ảnh. Hai đường có thể có trạng thái khác nhau. Ví dụ, trình duyệt có thể đang phát hình trong lúc backend báo thiếu file mô hình nhận diện.

`LatestCameraStream` liên tục đọc hình và giữ **ảnh mới nhất** cho worker. Nếu đã có ảnh mới hơn khi worker đọc tiếp, ảnh cũ được thay thế. Mỗi camera chỉ gửi một việc nhận diện tại một thời điểm và dùng chung nhóm xử lý với các camera khác. `infer()` bỏ ảnh nếu đến lượt xử lý mà ảnh đã cũ hơn **0,25 giây**. Cách này ưu tiên hình gần thời điểm hiện tại khi máy đang bận. Khi nhận ảnh từ lượt kết nối mới, worker đặt lại lịch sử AI để các ảnh của hai lượt kết nối được xử lý riêng.

Sau mỗi mẫu AI xử lý, `diagnostics.py` đóng gói kết quả như tọa độ khung người, điểm nghi ngã và trạng thái. Giao diện gọi riêng API `/api/cameras/{camera_id}/detections` để lấy dữ liệu này. Khi video đang phát và dữ liệu còn mới, giao diện tự vẽ khung **xanh** khi theo dõi, **vàng** khi nghi ngờ và **đỏ** khi đã xác nhận. [Đọc ảnh mới nhất](./vision/app/stream/latest_camera_stream.py), [CameraWorker](./app/cameras/runtime/worker.py), [Dữ liệu nhận diện](./app/cameras/runtime/diagnostics.py), [Khung màu trên web](../frontend/src/components/cameras/CameraDetectionOverlay.tsx)

#### Thuật toán camera C Lấy ảnh mới nhất và chuyển sang nhận diện

**Trong code** `LatestCameraStream` đọc ảnh. `CameraWorker.run()` gửi việc vào nhóm xử lý, sau đó `infer()` gọi `FallDetector.detect()`. [Giữ ảnh mới nhất](./vision/app/stream/latest_camera_stream.py), [CameraWorker](./app/cameras/runtime/worker.py)

**Đầu vào** là chuỗi ảnh camera kèm thời điểm đọc và mã lượt kết nối. **Đầu ra** là dữ liệu nhận diện mới và sự kiện nếu có cảnh báo.

```text
1. Luồng đọc camera giữ ảnh mới nhất. Ảnh đến sau có thể ghi đè ảnh trước.
2. Worker lấy ảnh chưa đọc và chuyển ảnh vào bộ đệm clip.
3. Nếu việc AI trước của camera đã xong hoặc chưa có, gửi ảnh vào nhóm AI.
4. Khi tới lượt xử lý, đặt lại lịch sử nếu kết nối đã đổi.
   Nếu ảnh cũ hơn 0,25 giây, bỏ qua lần xử lý ảnh đó.
5. Gọi Vision. Khi Vision thực sự lấy một mẫu, cập nhật dữ liệu khung màu.
6. Nếu Vision trả cả is_fall và alert, tạo sự kiện và gửi vào hàng đợi lưu.
```

Ví dụ, worker đang chờ kết quả của ảnh A. Ảnh B và C vẫn có thể đi vào bộ đệm clip nếu worker đọc được, còn lượt AI kế tiếp ưu tiên ảnh mới tại thời điểm có chỗ xử lý. Bộ lọc `0,25 giây` ở bước 4 kiểm tra độ trễ của việc được gửi qua nhóm AI. Nhịp chọn mẫu 5 ảnh mỗi giây thuộc thuật toán 1 của Vision.

### Khi lưu sự kiện và clip

`CameraWorker` tạo một sự kiện mới khi kết quả có cả `is_fall = true` và `alert = true`. Sự kiện chứa mã riêng, camera, nhóm, thời điểm, mã người đang theo dõi và điểm nhận diện. Worker gửi sự kiện vào hàng đợi để `CameraManager.write_events()` lưu vào Supabase. Khi lưu thành công, manager báo cho dịch vụ video rằng sự kiện đã có trong cơ sở dữ liệu.

1. **Giữ ảnh gần đây.** `video_buffer.py` lấy ảnh theo nhịp khoảng **10 ảnh mỗi giây**, nén thành JPEG và giữ tạm trong bộ nhớ. Nó tự bỏ ảnh cũ khi ảnh đã quá **20 giây** hoặc bộ đệm vượt **16 MiB**. Nhịp lấy ảnh cho clip chạy riêng với nhịp **5 mẫu mỗi giây** của AI.
2. **Lấy ảnh quanh thời điểm cảnh báo.** Khi nhận cảnh báo, bộ đệm lấy ảnh có sẵn trong khoảng **5 giây trước** mốc sự kiện và tiếp tục thu đến **10 giây sau** mốc đó. Ví dụ, với sự kiện mang mốc `14:00:10`, clip hướng tới khoảng `14:00:05–14:00:20`. Với nhánh chờ ít chuyển động, mốc sự kiện gắn với ảnh dẫn tới xác nhận và có thể muộn hơn lúc người bắt đầu ngã. Clip có thể ngắn hơn nếu camera mới bật, mất kết nối hoặc chạm giới hạn bộ nhớ.
3. **Ghép ảnh thành video.** Khi bộ đệm chốt clip và sự kiện đã được ghi, `video_encoding.py` tạo các mốc đều nhau để phát ở **10 hình mỗi giây**. Tại mỗi mốc phát, nó chọn ảnh gần nhất đã có ở mốc đó hoặc trước đó. Ví dụ, nếu ảnh thật có ở `0,0` và `0,2` giây, mốc phát `0,1` giây sẽ dùng lại ảnh `0,0`. FFmpeg ghép các ảnh thành file MP4 không có tiếng.
4. **Tải lên và mở quyền xem.** `video_service.py` điều phối việc tạo clip. `video_store.py` tải file lên kho riêng trong Supabase. Trạng thái `pending` nghĩa là đang chờ xử lý, `ready` là đã có clip, `failed` là không tạo hoặc lưu được clip, còn `expired` là đã hết hạn xem. Sự kiện có thể xuất hiện trong danh sách trước khi clip xem được. Clip có hạn lưu **30 ngày** tính từ thời điểm sự kiện. Khi người có quyền mở clip còn hạn, backend tạo liên kết xem có thời hạn tối đa **5 phút**.

[Bộ đệm ảnh](./app/cameras/video/video_buffer.py), [Ghép ảnh thành MP4](./app/cameras/video/video_encoding.py), [Xử lý clip](./app/cameras/video/video_service.py), [Lưu và cấp liên kết xem](./app/cameras/video/video_store.py), [Quy tắc lưu clip](../supabase/migrations/20261122045201_camera_event_videos.sql)

#### Thuật toán camera D Giữ ảnh quanh mốc cảnh báo

**Trong code** `CameraVideoBuffer.add()` giữ ảnh gần đây, `begin()` mở một clip và `VideoClip.append()` kiểm tra mốc ảnh nằm trong khoảng của clip. [Bộ đệm và giới hạn](./app/cameras/video/video_buffer.py)

**Đầu vào** là ảnh có thời điểm và mốc sự kiện `t`. **Đầu ra** là danh sách ảnh JPEG được chọn quanh `t`.

```text
1. Lấy ảnh theo nhịp gần 10 ảnh/giây, nén JPEG và thêm vào cuối hàng đợi.
2. Bỏ ảnh đầu hàng nếu đã cũ hơn 20 giây hoặc hàng vượt 16 MiB.
3. Khi có cảnh báo tại t, xin một chỗ xử lý clip và chép các ảnh sẵn có
   với thời điểm nằm trong đoạn từ t − 5 giây đến t + 10 giây.
4. Thêm ảnh mới trong phạm vi đó cho đến mốc t + 10 giây,
   khi clip chạm giới hạn 32 MiB, đổi kết nối hoặc gián đoạn ảnh quá 1 giây.
5. Gửi các ảnh đã giữ sang hàng đợi tạo MP4.
```

Nếu `t = 14:00:10`, ảnh trước `14:00:05` nằm ngoài khoảng được chọn, dù bộ đệm còn giữ ảnh đó. Bước 3 lấy được phần hình đã đọc trước cảnh báo vì hàng đợi ở bước 1 chạy liên tục.

#### Thuật toán camera E Ghép các ảnh có mốc không đều thành MP4

**Trong code** `encode_clip()` tính các mốc phát và dùng `bisect_right()` để tìm ảnh cho từng mốc. [Hàm encode_clip](./app/cameras/video/video_encoding.py)

**Đầu vào** là các ảnh theo thứ tự thời gian từ thuật toán camera D. **Đầu ra** là tệp MP4 và mốc bắt đầu, kết thúc.

```python
times = [sample[0] for sample in clip.frames]
count = max(1, round((times[-1] - times[0]) * FPS) + 1)
with images.open("wb") as stream:
    for index in range(count):
        position = bisect_right(times, times[0] + index / FPS) - 1
        stream.write(clip.frames[max(0, position)][1])
```

`count` là số hình cần xuất. Với `FPS = 10`, vòng lặp tạo mỗi mốc cách nhau `0,1 giây`. `bisect_right()` tìm chỗ ngay sau các ảnh có thời điểm nhỏ hơn hoặc bằng mốc đó. Trừ `1` để quay lại ảnh gần nhất đã có. Nếu ảnh thật ở `0,0` và `0,2 giây`, mốc `0,1 giây` dùng ảnh `0,0`. Sau khi sắp ảnh theo nhịp đều, FFmpeg ghép chúng thành MP4.

#### Thuật toán camera F Lưu sự kiện trước khi tải clip

**Trong code** `CameraManager.write_events()` ghi sự kiện. `CameraVideoService.consume()` chờ tín hiệu đã ghi, rồi `process()` lo việc mã hóa và tải clip. [Ghi sự kiện](./app/cameras/runtime/manager.py), [Xử lý clip](./app/cameras/video/video_service.py), [Lưu clip](./app/cameras/video/video_store.py)

**Đầu vào** là sự kiện đã xếp hàng và các ảnh clip nếu thu được. **Đầu ra** là bản ghi sự kiện và trạng thái clip.

```text
1. Đọc sự kiện từ hàng đợi và ghi vào Supabase. Nếu lỗi, giữ sự kiện đó để thử lại.
2. Báo cho dịch vụ video khi đã ghi sự kiện thành công.
3. Khi ảnh clip đã thu xong và có tín hiệu ở bước 2, ghép ảnh thành MP4.
4. Tải MP4 và cập nhật trạng thái ready. Thử lại khi thao tác lưu gặp lỗi.
5. Nếu quá trình tạo hoặc lưu clip thất bại, cập nhật failed khi có thể.
```

Danh sách sự kiện có thể hiện cảnh báo với clip còn `pending`, chẳng hạn lúc bước 1 đã xong nhưng bộ đệm vẫn đang chờ các ảnh sau mốc cảnh báo. Sau bước 4, trạng thái `ready` cho biết clip đã sẵn sàng để cấp liên kết xem.

### Tìm file cần đọc trong `cameras`

| Bạn muốn tìm hiểu | File cần mở |
| --- | --- |
| Web gửi gì khi thêm, sửa, xóa, kiểm tra hoặc xem camera | [`api/router.py`](./app/cameras/api/router.py), [`api/models.py`](./app/cameras/api/models.py) |
| Địa chỉ go2rtc, vị trí mô hình và số việc nhận diện được xử lý song song | [`config/settings.py`](./app/cameras/config/settings.py) |
| Nguồn camera được kiểm tra và mở trong go2rtc như thế nào | [`stream/sources.py`](./app/cameras/stream/sources.py), [`stream/bridge.py`](./app/cameras/stream/bridge.py) |
| Camera nào cần chạy, khi nào gọi AI và giao diện lấy kết quả ở đâu | [`runtime/manager.py`](./app/cameras/runtime/manager.py), [`runtime/worker.py`](./app/cameras/runtime/worker.py), [`runtime/diagnostics.py`](./app/cameras/runtime/diagnostics.py) |
| Quyền xem camera và nơi ghi dữ liệu sự kiện | [`storage/store.py`](./app/cameras/storage/store.py) |
| Ảnh trước và sau cảnh báo được giữ, ghép và lưu thế nào | [`video/video_buffer.py`](./app/cameras/video/video_buffer.py), [`video/video_encoding.py`](./app/cameras/video/video_encoding.py), [`video/video_service.py`](./app/cameras/video/video_service.py), [`video/video_store.py`](./app/cameras/video/video_store.py) |
