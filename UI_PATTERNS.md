# ElderCare AI UI Patterns

## Chọn cách hiển thị theo dữ liệu

| Dữ liệu | Pattern | Ví dụ trong dự án |
| --- | --- | --- |
| Số lượng, tiền và phép tổng hợp | `MetricGrid` với nhãn và phạm vi rõ ràng | Tổng quan, tổng thanh toán |
| Dữ liệu cá nhân và thông tin mô tả | `DetailsList` với cặp nhãn và giá trị | Thông tin cá nhân, liên hệ khẩn cấp, tiền sử |
| Nhiều đối tượng có dữ liệu riêng | Lưới hồ sơ hoặc danh sách chia hàng | Danh bạ người cao tuổi, thành viên, bệnh lý |
| Trạng thái đã được ghi nhận | `Badge` kèm nhãn, dùng icon nếu có ích | Liều đã uống, thuốc tạm ngừng, công việc quá hạn |
| Nội dung cần chú ý | `Callout` với tiêu đề và chi tiết sát nhau | Dị ứng đã biết, lỗi tải, cảnh báo camera |
| Công việc hoặc sự kiện theo thời gian | Lịch, danh sách theo giờ hoặc timeline | Lịch thuốc hôm nay, giai đoạn điều trị, lịch sử camera |
| Hàng dữ liệu có cùng cột | Bảng có caption, row header, cột số căn phải | Thanh toán và báo cáo Dashboard |
| Lịch sử nhiều chi tiết | Danh sách có thông tin chính trên hàng và `Disclosure` cho thông tin phụ | Lịch sử ghi nhận thuốc |
| Nội dung trao đổi | Vùng hội thoại có thứ tự thời gian và composer riêng | Tin nhắn nhóm, Unity chatbot |

## Phân cấp và chi tiết mở rộng

1. Đặt tiêu đề trang, tên đối tượng và thao tác chính ở đầu. Dùng `PageHeader` với mức heading theo ngữ cảnh.
2. Đặt thông tin thiết yếu ở tầm đọc đầu tiên. Trong hồ sơ sức khỏe, giữ cảnh báo dị ứng ở trên bệnh lý và ghi chú. Trong quản lý thuốc, đặt giờ uống, tên, liều, hướng dẫn và thao tác ghi nhận trong lịch hôm nay.
3. Đặt metadata dưới giá trị hoặc trong một cột riêng. Dùng `Disclosure` cho đơn kê, kế hoạch nhiều giai đoạn, lịch sử chi tiết và thuốc đã kết thúc hoặc đã ngừng. Giữ tên, hàm lượng và trạng thái thuốc nhìn thấy khi đóng.
4. Dùng mô tả có ý nghĩa cho dữ liệu thiếu. Phân biệt hồ sơ dị ứng chưa cập nhật với hồ sơ ghi nhận không dị ứng. Với lịch sử cũ, giữ thông tin về giờ hẹn chưa xác minh và liều chưa được lưu.
5. Hiển thị bản in A4 theo thứ tự đọc một cột. Kế hoạch thuốc trong bản tổng hợp có đầy đủ giai đoạn để dùng khi in.

## Thành phần tái sử dụng

- `PageHeader` tạo hệ phân cấp cho trang và khu vực, hỗ trợ vùng hành động và thành phần dẫn đầu.
- `DetailsList` dùng `dl` và hỗ trợ grid, danh sách dọc, giá trị dài và số có độ rộng đều.
- `MetricGrid` dùng cấu trúc nhãn–giá trị, có phạm vi thời gian tùy chọn.
- `IconTile`, `Badge` và `Callout` dùng semantic token từ theme.
- `Disclosure` dùng `details/summary` để hỗ trợ bàn phím. `TabNavigation` cung cấp điều hướng theo nhóm nhìn thấy được và thao tác bằng mũi tên.
- `EmptyState`, `LoadingState`, `PageLoading`, `LoadError` và `FeedbackMessage` dùng chung cho các trạng thái tải.
- `TreatmentStatusBadge`, `MedicationStatusBadge`, `TodayMedicationDoses` và `MedicationPlanPreview` dùng tại các màn hình thuốc và bản tổng hợp khi phù hợp.

## Ví dụ và anti-pattern

| Nên dùng | Cần tránh |
| --- | --- |
| Giờ có số đều, tên và liều rõ, hướng dẫn dưới liều | Một đoạn văn nối giờ, tên, liều và hướng dẫn |
| Tối đa bảy nhãn ngày theo lịch đã lưu, ngày không có lịch có kiểu và tên truy cập riêng | Dùng chỉ màu nền để phân biệt ngày có lịch |
| Trạng thái bệnh lấy từ hồ sơ và hiển thị cùng tên bệnh | Tự suy luận mức độ rủi ro dựa trên dữ liệu thiếu |
| Mở rộng thuốc đã ngừng để xem kế hoạch và thao tác phù hợp quyền hiện tại | Hiển thị đầy đủ mọi kế hoạch trong mỗi thẻ ngay từ đầu |
| Báo cáo dùng tổng và phạm vi có sẵn trong dữ liệu | Thêm KPI, phần trăm hoặc biểu đồ để lấp khoảng trống |
| Bảng cuộn cục bộ, cột số căn phải, lịch ngày hoặc tuần có nhãn | Để bảng làm tràn toàn trang trên điện thoại |
| Vùng nhập và lỗi rõ ràng, tiêu điểm nhìn thấy khi dùng bàn phím | Form chỉ dùng placeholder hoặc icon không tên truy cập |

## Kiểm tra sau khi thay đổi

Kiểm tra light và dark mode, kích thước điện thoại, tablet và desktop, dữ liệu thiếu, tiếng Việt dài và danh sách đông. Thử bàn phím ở tab, disclosure, dialog và vùng cuộn. Xác nhận thao tác hiển thị đúng với trạng thái và quyền hiện hành. Với thay đổi ảnh hưởng bản tổng hợp, kiểm tra print preview A4. Chạy typecheck, lint, build và kiểm thử liên quan.
