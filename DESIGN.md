# ElderCare AI Design System

## Bản sắc và nguyên tắc

ElderCare AI phục vụ người cao tuổi, người thân và thành viên chăm sóc. Một màn hình cần cho người đọc biết họ đang xem hồ sơ nào, thông tin nào cần chú ý và họ có thể làm gì tiếp theo. Dùng bố cục và thứ tự đọc để làm nổi bật thông tin trước khi tăng độ đậm hoặc thêm màu.

Đặt dữ liệu có thời hạn hoặc cần thao tác ở đầu màn hình. Phân biệt rõ giá trị, nhãn, đơn vị và trạng thái. Hiển thị nội dung tiếng Việt đúng dấu và để dữ liệu dài tự xuống dòng. Dùng chiều rộng theo nghiệp vụ. Hội thoại có chiều rộng đọc giới hạn, trong khi bảng, lịch và camera có thể dùng hết vùng làm việc.

## Nền tảng

- Tailwind CSS v4 qua PostCSS, shadcn/ui `base-maia`, Base UI và HugeIcons. `frontend/components.json` trỏ đến `frontend/app/globals.css`, nơi khai báo biến cho light mode, dark mode và ánh xạ Tailwind.
- Primitives và các composition có sẵn nằm trong `src/components/ui` và `components/ui`. Các composition dùng qua nhiều nghiệp vụ nằm trong `src/components/shared`. Thành phần có ngữ nghĩa nghiệp vụ nằm trong thư mục tính năng.
- Dùng Plus Jakarta Sans ở weight 400, 500, 600 và 700, với tập con Latin và tiếng Việt. Dùng Geist Mono cho nội dung kỹ thuật. Dùng `tabular-nums` cho thời gian, tiền, số lượng và chỉ số cần so sánh.

## Màu

Vàng champagne là màu chủ đạo của ElderCare AI. Dùng cho hành động chính, liên kết, vòng focus và dấu điều hướng. Nền nội dung dùng xám ấm ở chế độ sáng và than chì ở chế độ tối. Indigo làm điểm nhấn phụ và biểu thị thông tin.

| Token nhận diện | Sáng | Tối | Cách dùng |
| --- | --- | --- | --- |
| `primary` / `primary-foreground` | `#876321` / `#ffffff` | `#d9ba7c` / `#271e14` | Vàng champagne và chữ trên nút chính |
| `primary-dark` | `#76551d` | `#a88143` | Sắc vàng đậm của thương hiệu |
| `primary-light` | `#f5ebd7` | `#352d22` | Nền nhẹ cho trạng thái chọn |
| `secondary` | `#6366f1` | `#818cf8` | Nhận diện Indigo và chuỗi biểu đồ |
| `background` / `foreground` | `#f7f6f3` / `#252a32` | `#1c2027` / `#f1f0ed` | Nền trang và chữ chính |
| `card` | `#ffffff` | `#242830` | Form, panel, bảng, hộp thoại |
| `accent` / `accent-foreground` | `#eef2ff` / `#4338ca` | `#1e1b4b` / `#a5b4fc` | Bổ sung ngữ cảnh và thông tin |
| `auth-gradient-start` / `auth-gradient-end` | `#f7f6f3` / `#eae3d7` | `#14171c` / `#302921` | Nền chuyển sắc của Đăng nhập và Đăng ký |

| Cặp token | Sáng | Tối | Ngữ nghĩa |
| --- | --- | --- | --- |
| `brand-soft` / `brand-ink` | `#f5ebd7` / `#876321` | `#352d22` / `#d9ba7c` | Vùng chọn, dữ liệu chính, liên kết |
| `success-soft` / `success-ink` | `#edf8ef` / `#166534` | `#163425` / `#86efac` | Hoàn thành, xác nhận, ổn định |
| `warning-soft` / `warning-ink` | `#fff6de` / `#854d0e` | `#3c2e16` / `#fcd678` | Tạm ngừng, quá giờ, cần kiểm tra |
| `info-soft` / `info-ink` | `#eef2ff` / `#4338ca` | `#1e1b4b` / `#a5b4fc` | Thông tin bổ sung, sắp tới |
| `danger-soft` / `danger-ink` | `#fff1f4` / `#9f1239` | `#42242b` / `#fda4af` | Dị ứng đã ghi, lỗi, thao tác dừng hoặc xóa |
| `surface-secondary` / `supporting-ink` | `#efeee9` / `#5c626b` | `#292d35` / `#b9bec6` | Vùng nền nhẹ, metadata và trạng thái trung tính |

`action-secondary` dùng Indigo `#4f46e5` ở chế độ sáng và `#818cf8` ở chế độ tối. `control-border` dùng `#78766e` và `#777e89` để nhận biết biên ô nhập. Chuỗi đầu tiên của biểu đồ dùng màu chủ đạo. Màu hoàn thành, cảnh báo, lỗi và mức rủi ro đi kèm nhãn trạng thái.

## Điều hướng

Sidebar dùng nền sáng `#f7f4ed` chuyển nhẹ sang `#f2eee4` trong cả hai chế độ màu. Các mục chữ nằm dọc đường kẻ `#a89d8d`. Mục hiện tại dùng chữ đậm, vạch cạnh và gạch chân vàng `#876321`. Các nhóm con mở bằng nút có chevron. Nút ba gạch thu gọn menu trên desktop và mở menu trên điện thoại. Mục Tài khoản trong sidebar mở hồ sơ cá nhân. Các thao tác tài khoản nằm trong menu ở góc phải thanh đầu trang.

## Typography và khoảng cách

| Vai trò | Quy cách |
| --- | --- |
| Tiêu đề trang | `text-page-title`, 26–34 px, weight 700, line-height 1.2 |
| Tiêu đề khu vực | `PageHeader as="h2"` hoặc `h3`, 18 px, weight 600 |
| Tên hồ sơ, tên thuốc | 18–20 px, weight 600, có thể xuống dòng |
| Giá trị chính | Weight 500–600. Dùng 18–24 px cho giờ và chỉ số chính |
| Chữ nội dung | `text-body` 15 px, line-height 1.6 hoặc `text-sm` 14 px |
| Nhãn và metadata | `text-meta` 13 px, line-height 1.5, `text-muted-foreground` |

Dùng spacing mặc định 4 px của Tailwind. Ghép icon và nhãn bằng 8–12 px, chia nội dung trong panel bằng 12–16 px, cách nhóm lớn bằng 20–24 px. `workspace` có lề 16/24/32 px và giới hạn rộng 96 rem. Các trang hội thoại thu hẹp theo chiều rộng đọc. Lưới ưu tiên một cột trên điện thoại và mở thêm cột khi nội dung đủ chỗ.

Radius gốc 10 px. Control thông thường dùng `rounded-lg`, panel dùng `rounded-xl` hoặc `rounded-2xl`, badge dùng `rounded-full`. Dành shadow rõ hơn cho menu, sheet và dialog nổi.

Không dùng viền nhấn, dải màu hoặc bóng đổ mô phỏng viền ở bất kỳ cạnh nào của card, panel, banner hoặc khối cảnh báo, kể cả cạnh trên và dưới. Khi cần viền bao, dùng token `border` với cùng độ dày và màu ở cả bốn cạnh. Dùng nền, tiêu đề, biểu tượng hoặc nhãn trạng thái để tạo điểm nhấn.

## Tương tác và khả năng tiếp cận

- Dùng HugeIcons theo ý nghĩa nghiệp vụ. Icon kèm nhãn là trang trí. Nút chỉ có icon cần tên truy cập và dùng `IconButton` khi phù hợp.
- Mục tiêu WCAG AA là 4.5:1 cho chữ thường, 3:1 cho chữ lớn, viền control cần nhận biết và chỉ báo focus. Kiểm tra trên đúng nền ở cả hai theme. Luôn đặt nhãn chữ cạnh màu trạng thái.
- Giữ focus nhìn thấy được khi dùng Tab. Với tablist, hỗ trợ phím mũi tên, Home và End. Dialog giữ focus trong phạm vi modal và có nút Đóng. Vùng bảng cuộn ngang có tên truy cập và nhận focus.
- Ưu tiên mục tiêu tương tác 40 px cho tab và control chính. Dùng trạng thái loading, empty, error có nội dung và hành động phù hợp. Chuyển động ngắn phục vụ phản hồi và tôn trọng `prefers-reduced-motion`.
- Form giữ nhãn luôn hiển thị, dùng field errors sát trường và làm rõ hành động chính, phụ, xác nhận thao tác phá hủy. Dùng grid cho trường ngắn có liên hệ và dành cả hàng cho nội dung dài.

## Nguồn tham khảo

- Cảnh báo có tiêu đề và lịch nhiều mốc theo thứ tự đọc. [ReUI Alert](https://reui.io/components/alert) · [ReUI Timeline](https://reui.io/components/timeline)
- Phân cấp typography, chỉ số tóm tắt và ghép lớp sidebar với vùng nội dung. [Untitled UI](https://www.untitledui.com/react/components) · [shadcn/ui Blocks](https://ui.shadcn.com/blocks)
- Bố cục quản trị theo nghiệp vụ và hàng bảng có cột đối chiếu. [Shadcn UI Kit](https://shadcnuikit.com/admin-dashboard) · [Shadcnblocks Data Table](https://www.shadcnblocks.com/blocks/data-table)
- Tham khảo các ví dụ ứng dụng công khai trên trang Mobbin. Dùng hướng dẫn trong kho mã nguồn tweakcn cho cách tập trung hóa token vì trang chủ trình chỉnh sửa không trả về nội dung đọc được. [Mobbin](https://mobbin.com/) · [tweakcn](https://github.com/jnsahaj/tweakcn)
- Trạng thái rõ bằng chữ, nội dung dễ đọc, khả năng truy cập trong ngữ cảnh chăm sóc. [NHS Design System](https://service-manual.nhs.uk/design-system)
