<p align="center">
  <img src="frontend/public/icons/eldercare-192.png" width="96" alt="Biểu tượng Hestia">
</p>

<h1 align="center">Hestia</h1>

<p align="center">Hệ thống quản lý và hỗ trợ chăm sóc người cao tuổi, tích hợp trợ lý AI và phát hiện té ngã.</p>

<p align="center">
  <a href="#chức-năng">Chức năng</a> ·
  <a href="#chạy-nhanh">Chạy nhanh</a> ·
  <a href="#kiến-trúc">Kiến trúc</a> ·
  <a href="#demo-nhận-diện-ngã">Demo nhận diện ngã</a> ·
  <a href="#kiểm-thử">Kiểm thử</a>
</p>

Hestia giúp gia đình và người chăm sóc cùng theo dõi hồ sơ, lịch thuốc, lịch hẹn và công việc của người cao tuổi. Khi nhận ca, người chăm sóc có thể xem liều nào đã dùng hoặc hỏi trợ lý AI về thông tin trong nhóm. Nếu hệ thống phát hiện dấu hiệu té ngã, người dùng có thể mở lịch sử camera để xem thời điểm và clip nếu có.

## Chức năng

| Phân hệ | Thao tác |
| --- | --- |
| Nhóm chăm sóc | Chủ nhóm thêm hồ sơ, mời thành viên, phân công người chăm sóc và cấp quyền chỉnh sửa. Người chăm sóc xem hồ sơ theo phân công. |
| Hồ sơ sức khỏe | Lưu thông tin cá nhân, chỉ số sức khỏe, bệnh lý, dị ứng và lịch hẹn. |
| Thuốc và công việc | Lập lịch dùng thuốc, ghi nhận từng liều, theo dõi công việc và xem báo cáo theo nhóm. |
| Trợ lý AI | Hỏi về dữ liệu đã lưu, chẳng hạn “Liều sáng nay của bà đã được ghi nhận chưa?”. Trợ lý lấy ngữ cảnh từ dữ liệu tài khoản được phép xem trong nhóm đã chọn. |
| Camera | Xem luồng trực tiếp, trạng thái nhận diện, lịch sử sự kiện và clip theo camera. |
| Điều phối | Nhắn tin trong nhóm, theo dõi khoản thanh toán và lưu chứng từ. |
| Cộng đồng và quản trị | Đăng bài, tìm người chăm sóc và nhắn tin trực tiếp. Quản trị viên xử lý nội dung, tài khoản, báo cáo vi phạm và yêu cầu hỗ trợ. |

## Chạy nhanh

Các lệnh dưới đây dùng PowerShell trên Windows. Demo nhận diện ngã chạy độc lập với web và Supabase. [Chạy demo](#demo-nhận-diện-ngã)

### 1. Khởi động web

Cần Git, Node.js 22.12 trở lên và npm. Phần web cần một dự án Supabase đã có schema Hestia, bao gồm các bảng, chính sách RLS và tài nguyên Storage. Thư mục `supabase/` trong workspace nằm ngoài các tệp Git theo dõi, nên bản clone cần cấu hình Supabase từ người quản lý dự án để chạy đầy đủ.

```powershell
git clone https://github.com/bakroe112/DoAnTN.git
cd DoAnTN\frontend
npm ci
```

Tạo tệp `frontend/.env.local` với URL và khóa công khai của dự án Supabase:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

Nếu dùng trợ lý hoặc camera, điền thêm các biến ở phần [Cấu hình](#cấu-hình).

```powershell
npm run dev
```

Mở [http://localhost:3000](http://localhost:3000), đăng nhập và chọn nhóm chăm sóc. Chủ nhóm có thể tạo nhóm mới từ trang **Nhóm chăm sóc**.

### 2. Khởi động camera trên web

Mở terminal khác tại thư mục gốc dự án. Cài Python 3.13 và tải trọng số `yolov8s-pose.pt` trước khi bật nhận diện. [Trọng số YOLOv8s-Pose](https://github.com/ultralytics/assets/releases/download/v8.3.0/yolov8s-pose.pt)

```powershell
cd backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item camera.env.example .env
```

Đặt trọng số tại `backend/vision/weights/yolov8s-pose.pt`. Sau khi điền cấu hình Supabase và tạo `CAMERA_SOURCE_KEY` trong `backend/.env`, chạy:

```powershell
.\venv\Scripts\python.exe run_cameras.py --download
```

Lệnh tải go2rtc cho Windows và chạy cùng FastAPI. Những lần sau chạy `.\venv\Scripts\python.exe run_cameras.py`. Trên nền tảng khác, đặt `GO2RTC_BIN` trỏ đến tệp thực thi go2rtc tương ứng và chạy script bằng Python trong môi trường ảo.

Đặt `CAMERA_API_URL=http://127.0.0.1:8000` trong `frontend/.env.local` rồi khởi động lại web. Vào **Camera** trong nhóm, thêm nguồn và thử kết nối trước khi bật luồng. [FastAPI cục bộ](http://127.0.0.1:8000/docs)

## Cấu hình

| Tệp | Biến | Dùng cho |
| --- | --- | --- |
| `frontend/.env.local` | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Đăng nhập và truy cập dữ liệu theo quyền của tài khoản. |
| `frontend/.env.local` | `GEMINI_API_KEY`, `CHAT_HISTORY_SECRET` | Trợ lý Gemini và bảo vệ phiên lịch sử hội thoại. |
| `frontend/.env.local` | `CAMERA_API_URL` | Địa chỉ FastAPI để Next.js chuyển tiếp yêu cầu camera. |
| `frontend/.env.local` | `SUPABASE_SERVICE_ROLE_KEY` | Tác vụ quản trị tài khoản phía máy chủ. |
| `frontend/.env.local` | `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Đăng ký Web Push. Phải khớp với khóa công khai của dịch vụ gửi thông báo. |
| `backend/.env` | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY` | Backend camera dùng cùng dự án Supabase với web. |
| `backend/.env` | `CAMERA_SOURCE_KEY`, `CAMERA_ALLOWED_NETWORKS` | Mã hóa URL nguồn và giới hạn dải IP camera. |
| `backend/.env` | `GO2RTC_API_URL`, `GO2RTC_RTSP_URL`, `CAMERA_TURN_URLS` | Kết nối go2rtc và cấu hình TURN khi xem từ mạng khác. |

Tạo `CHAT_HISTORY_SECRET` bằng lệnh sau. Giữ cùng một giá trị trên các phiên bản web chạy trong cùng môi trường. [Cấu hình chatbot](frontend/README.md)

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Tạo `CAMERA_SOURCE_KEY` từ thư mục `backend`. Giữ lại khóa để backend đọc được các URL camera đã lưu.

```powershell
.\venv\Scripts\python.exe -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Giữ khóa `service_role`, khóa Gemini và các khóa bí mật trong môi trường máy chủ. Web Push và các kênh chat cần cấu hình gửi riêng phía Supabase. [Biến môi trường camera](backend/camera.env.example)

## Kiến trúc

```mermaid
flowchart LR
    User["Người dùng"] --> Web["Next.js · React"]
    Web --> DB["Supabase · Auth / PostgreSQL / Storage"]
    Web --> AI["Gemini"]
    Web --> API["FastAPI · Camera"]
    Camera["Camera IP"] --> Gateway["go2rtc"]
    Gateway -->|WebRTC| User
    Gateway -->|RTSP| Vision["YOLOv8s-Pose · ByteTrack · Bộ luật ngã"]
    Vision --> API
    API -->|Sự kiện và clip| DB
```

- **Web** xử lý hồ sơ, thuốc, nhắn tin và phân quyền. Trợ lý đọc dữ liệu được phép xem trước khi gửi ngữ cảnh sang Gemini.
- **Camera** dùng go2rtc để đưa hình trực tiếp đến trình duyệt qua WebRTC. Tiến trình nhận diện đọc luồng RTSP và trả về dữ liệu để web vẽ khung quanh người.
- **Sự kiện ngã** lưu theo camera. Backend dùng các khung hình gần thời điểm phát hiện để tạo clip xem lại khi có đủ dữ liệu. [Luồng xử lý camera và té ngã](backend/nhan-dien-te-nga-va-camera.md)

## Demo nhận diện ngã

Từ thư mục gốc dự án, chạy các lệnh dưới đây. Đặt trọng số theo phần [Khởi động camera trên web](#2-khởi-động-camera-trên-web). Môi trường đã cài `backend/requirements.txt` có thể chạy thẳng lệnh demo.

```powershell
cd backend
python -m venv venv
.\venv\Scripts\python.exe -m pip install -r vision/requirements.txt
.\venv\Scripts\python.exe test.py --source 0
```

Thay `0` bằng URL luồng camera nếu dùng nguồn khác. Khung xanh là đang theo dõi, vàng là nghi ngã, đỏ là bộ luật đã xác nhận sự kiện. Nhấn `q` để thoát. Thêm `--trace` để xem ID, góc thân, mức hạ hông và tọa độ khung. Danh sách trống nghĩa là mẫu đó không có người được theo dõi.

Để xử lý video có sẵn, đặt `video.mp4` trong `backend` và chạy:

```powershell
.\venv\Scripts\python.exe -m vision.app.main video --source video.mp4 --output demo.mp4
```

### Bộ luật phát hiện

YOLOv8s-Pose lấy tọa độ khớp ở 5 mẫu mỗi giây theo cấu hình mặc định. ByteTrack giữ ID để bộ luật so sánh các mẫu của cùng một người. Góc thân được tính từ đường nối trung điểm hai vai và trung điểm hai hông khi các khớp này đủ rõ.

1. Khi thân lệch tối đa **35°** so với phương thẳng đứng, lưu vị trí hông và chiều cao khung người làm mốc.
2. Trong vòng **3 giây**, nếu hông hạ ít nhất **18%** chiều cao khung ở mốc và thân nghiêng ít nhất **60°**, đánh dấu nghi ngã. Báo ngay nếu hông hạ ít nhất **25%** trong **1 giây** và góc thân tăng ít nhất **25°** so với mẫu hợp lệ trước. Trường hợp còn lại cần duy trì góc thân tối thiểu **50°** trong **0,4 giây**.
3. Sau khi đã có mốc tư thế thẳng, bộ luật cũng xét khung người khi khó đo góc thân. Nếu tâm khung hạ ít nhất **18%**, chiều cao còn tối đa **65%** so với mốc và khung rộng ít nhất **1,15 lần** chiều cao, bộ luật báo ngã sau **0,8 giây** duy trì tư thế đó.

Góc camera và vật cản có thể ảnh hưởng đến kết quả nhận diện. Có thể xem lại clip nếu clip đã sẵn sàng. [Mã nguồn bộ luật](backend/vision/app/detector/fall_rules.py)

## Kiểm thử

Chạy kiểm tra mã nguồn web từ `frontend`:

```powershell
npm run lint
npm run typecheck
```

Chạy bộ kiểm thử luật phát hiện ngã từ `backend` sau khi cài thư viện. Các ca kiểm thử dùng dữ liệu tư thế mô phỏng nên không cần webcam hoặc trọng số YOLO.

```powershell
.\venv\Scripts\python.exe -m unittest discover -s vision/tests -p "test_*.py"
```

Để kiểm tra luồng sử dụng trên web, chọn một nhóm có dữ liệu mẫu. Mở một liều trong **Quản lý thuốc**, hỏi trợ lý về đúng liều đó, rồi đối chiếu với lịch thuốc. Trong **Camera**, mở một sự kiện có sẵn và kiểm tra tên camera, thời điểm và trạng thái clip.

## Cấu trúc dự án

```text
DoAnTN/
├── frontend/        Giao diện Next.js, API web và trợ lý AI
├── backend/
│   ├── app/         API camera, quản lý luồng và lưu clip
│   └── vision/      Nhận diện tư thế, bộ luật ngã và kiểm thử
├── android/         Script đóng gói bản web thành Trusted Web Activity
├── DESIGN.md        Quy ước thiết kế giao diện Hestia
└── UI_PATTERNS.md    Các mẫu giao diện dùng chung
```

## Đồ án

**Development of an Elderly Care Management and Support System Integrating an AI Assistant and Fall Detection**

Lê Thị Thu Hương · Lớp 22SE1 · GVHD ThS. Trịnh Thị Ngọc Linh

[Thiết kế Hestia](DESIGN.md) · [Mẫu giao diện](UI_PATTERNS.md)
