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

Một ảnh chụp người đang ở thấp có thể là lúc họ ngồi xuống, cúi nhặt đồ hoặc vừa ngã. Vì thế, hệ thống xem **tư thế thay đổi thế nào qua nhiều ảnh liên tiếp**. Quy trình gồm lấy mẫu ảnh, tìm các điểm cơ thể, đo độ hạ của hông và góc thân rồi áp dụng bộ luật cảnh báo.

Các khối **mã giả** ghi lại thứ tự xử lý bằng tiếng Việt. Các khối **Python** trích phần tính toán chính từ code. Mỗi thuật toán có đầu vào, đầu ra và tên hàm để bạn mở đúng chỗ trong dự án.

### Thuật toán 1 Lấy mẫu ảnh trực tiếp

**Trong code** mốc lấy ảnh do `FrameSampler.accept()` quyết định. `FallDetector.detect()` gọi hàm này trước khi đưa ảnh sang YOLO. [FrameSampler](./vision/app/detector/runtime.py), [FallDetector](./vision/app/detector/fall_detector.py)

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

**Trong code** `PoseTracker.track_batch()` gọi YOLO của Ultralytics để tìm người và điểm cơ thể. NMS nằm trong bước lọc kết quả của thư viện. [PoseTracker](./vision/app/detector/pose.py), [Tài liệu YOLOv8 của Ultralytics](https://docs.ultralytics.com/models/yolov8/), [Tài liệu NMS của Ultralytics](https://docs.ultralytics.com/reference/utils/nms/)

**Đầu vào** là ảnh đã chọn. **Đầu ra** là các khung người và 17 điểm cơ thể tương ứng.

```text
1. YOLO đọc ảnh và rút ra đặc trưng ở nhiều mức chi tiết.
2. Từ các đặc trưng, dự đoán khung người, điểm của khung và 17 điểm cơ thể.
3. Lọc các khung có điểm thấp theo ngưỡng cấu hình.
4. NMS xét khung từ điểm cao xuống thấp.
   Giữ khung đang xét và loại các khung điểm thấp hơn nếu IoU vượt ngưỡng.
5. Trả các khung đã giữ, kèm các điểm cơ thể của từng khung.
```

`PoseTracker` dùng mô hình có sẵn `yolov8s-pose.pt` theo cấu hình mẫu. Mạng đọc một ảnh, kết hợp đặc trưng ở nhiều mức chi tiết để nhận ra người ở các kích thước khác nhau, rồi dự đoán khung bao quanh người và **17 điểm trên cơ thể** như mũi, vai, hông, đầu gối và cổ chân. Mỗi điểm gồm vị trí ngang `x`, vị trí dọc `y` và độ tin cậy của vị trí đó. Vậy một ảnh của một người có `17 × 3 = 51` con số về tư thế. [PoseTracker](./vision/app/detector/pose.py), [Tài liệu YOLOv8 của Ultralytics](https://docs.ultralytics.com/models/yolov8/), [Bộ điểm cơ thể COCO](https://docs.ultralytics.com/datasets/pose/)

Một người có thể tạo ra nhiều khung gần như trùng nhau. Bước 4 lọc các khung đó bằng **IoU**, tức diện tích phần giao chia cho diện tích phần hợp của hai khung. Nếu hai khung đều có diện tích `100` và đè lên nhau `80`, phần hợp là `120` và IoU là `80/120 ≈ 0,67`. Với `pose.iou = 0,70` trong cấu hình mẫu, riêng phép so sánh này chưa làm loại khung điểm thấp hơn. [Cấu hình mẫu](./vision/app/detector/config.py)

### Thuật toán 3 ByteTrack gắn mã người qua nhiều ảnh

**Trong code** `PoseTracker.track_batch()` gọi `model.track(..., persist=True, tracker=...)` và truyền cấu hình `bytetrack.yaml`. Tùy chọn `persist=True` giữ trạng thái theo dõi giữa các ảnh. [Lệnh gọi tracker](./vision/app/detector/pose.py), [Bài báo ByteTrack](https://arxiv.org/abs/2110.06864)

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

### Thuật toán 4 Phát hiện ngã theo thời gian

`RuleFallMonitor` giữ mốc riêng cho mỗi ID. Khi góc thân lệch tối đa **35°** so với phương thẳng đứng, bộ luật ghi vị trí hông và chiều cao khung người. Đường nối vai với hông cho biết góc thân. Hệ thống có thể dùng cặp vai–hông cùng bên nếu bên còn lại bị che.

1. Nếu trong **3 giây** hông hạ ít nhất **18%** chiều cao khung ở tư thế thẳng và thân nghiêng ít nhất **60°**, đánh dấu nghi ngã.
2. Nếu trong **1 giây** hông hạ ít nhất **25%** và góc thân tăng ít nhất **25°** so với mẫu hợp lệ trước đó, phát cảnh báo ngay. Trường hợp còn lại cần **0,4 giây** quan sát thân nghiêng ít nhất **50°**.
3. Khi tư thế nằm khó đo từ khớp, dùng khung người để xác nhận. Tâm khung cần hạ ít nhất **18%** chiều cao ban đầu, chiều cao còn tối đa **65%** và chiều rộng ít nhất **1,15 lần** chiều cao. Nếu duy trì **0,8 giây**, phát cảnh báo.

Một sự kiện được phát một lần. Khung đỏ giữ trạng thái xác nhận cho đến khi người đó trở lại tư thế thân thẳng trong **1 giây**, hoặc lượt theo dõi kết thúc. [Bộ luật](./vision/app/detector/fall_rules.py)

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

Từ go2rtc, video đi theo hai đường. **WebRTC** đưa video đến trình duyệt để người dùng xem. FastAPI kiểm tra quyền và chuyển thông tin bắt tay kết nối giữa trình duyệt và go2rtc. **RTSP** đưa video từ go2rtc đến `CameraWorker` để backend đọc từng ảnh. Hai đường có thể có trạng thái khác nhau. Ví dụ, trình duyệt có thể đang phát hình trong lúc backend báo thiếu trọng số YOLO Pose.

`LatestCameraStream` liên tục đọc hình và giữ **ảnh mới nhất** cho worker. Nếu đã có ảnh mới hơn khi worker đọc tiếp, ảnh cũ được thay thế. Mỗi camera chỉ gửi một việc nhận diện tại một thời điểm và dùng chung nhóm xử lý với các camera khác. `infer()` bỏ ảnh nếu đến lượt xử lý mà ảnh đã cũ hơn **0,25 giây**. Cách này ưu tiên hình gần thời điểm hiện tại khi máy đang bận. Khi nhận ảnh từ lượt kết nối mới, worker đặt lại lịch sử AI để các ảnh của hai lượt kết nối được xử lý riêng.

Sau mỗi mẫu AI xử lý, `diagnostics.py` đóng gói kết quả như tọa độ khung người, góc thân, mức hạ hông và trạng thái. Giao diện gọi riêng API `/api/cameras/{camera_id}/detections` để lấy dữ liệu này. Khi video đang phát và dữ liệu còn mới, giao diện tự vẽ khung **xanh** khi theo dõi, **vàng** khi nghi ngờ và **đỏ** khi đã xác nhận. [Đọc ảnh mới nhất](./vision/app/stream/latest_camera_stream.py), [CameraWorker](./app/cameras/runtime/worker.py), [Dữ liệu nhận diện](./app/cameras/runtime/diagnostics.py), [Khung màu trên web](../frontend/src/components/cameras/CameraDetectionOverlay.tsx)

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

`CameraWorker` tạo một sự kiện mới khi kết quả có cả `is_fall = true` và `alert = true`. Sự kiện chứa mã riêng, camera, nhóm, thời điểm, và mã người đang theo dõi. Worker gửi sự kiện vào hàng đợi để `CameraManager.write_events()` lưu vào Supabase. Khi lưu thành công, manager báo cho dịch vụ video rằng sự kiện đã có trong cơ sở dữ liệu.

1. **Giữ ảnh gần đây.** `video_buffer.py` lấy ảnh theo nhịp khoảng **10 ảnh mỗi giây**, nén thành JPEG và giữ tạm trong bộ nhớ. Nó tự bỏ ảnh cũ khi ảnh đã quá **20 giây** hoặc bộ đệm vượt **16 MiB**. Nhịp lấy ảnh cho clip chạy riêng với nhịp **5 mẫu mỗi giây** của AI.
2. **Lấy ảnh quanh thời điểm cảnh báo.** Khi nhận cảnh báo, bộ đệm lấy ảnh có sẵn trong khoảng **5 giây trước** mốc sự kiện và tiếp tục thu đến **10 giây sau** mốc đó. Ví dụ, với sự kiện mang mốc `14:00:10`, clip hướng tới khoảng `14:00:05–14:00:20`. Với nhánh chờ xác nhận tư thế, mốc sự kiện gắn với ảnh dẫn tới xác nhận và có thể muộn hơn lúc người bắt đầu ngã. Clip có thể ngắn hơn nếu camera mới bật, mất kết nối hoặc chạm giới hạn bộ nhớ.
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
