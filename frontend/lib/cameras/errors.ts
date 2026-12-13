const cameraMessages = new Set([
  "Tên camera không được để trống",
  "Địa chỉ không hợp lệ. Dùng IP trong mạng camera được phép và URL đúng loại kết nối.",
  "Vui lòng đăng nhập để xem camera",
  "Phiên đăng nhập không hợp lệ",
  "Bạn không có quyền truy cập camera này",
  "Chỉ chủ nhóm được quản lý camera",
  "Bạn không còn quyền xem nhóm này",
  "Camera không tồn tại hoặc bạn không có quyền xem",
  "Camera đang tắt",
  "Camera đang kết nối lại, vui lòng thử lại",
  "Chưa có hình ảnh mới từ camera.",
  "Camera yêu cầu tài khoản hoặc mật khẩu khác. Kiểm tra thông tin đăng nhập camera.",
  "Không tìm thấy luồng camera. Kiểm tra đường dẫn trong URL RTSP.",
  "Nguồn camera chưa cung cấp video. Kiểm tra IP, cổng, đường dẫn và tài khoản.",
  "Không giải mã được hình ảnh từ camera",
  "Camera chưa cung cấp được video. Vui lòng kiểm tra nguồn phát.",
  "Camera từ chối kết nối. Kiểm tra cổng và bật phát luồng trong ứng dụng camera.",
  "Quá thời gian chờ mở camera. Kiểm tra kết nối mạng và ứng dụng phát luồng.",
  "Sự kiện không tồn tại hoặc bạn không có quyền xem",
  "Video đã hết hạn lưu trữ",
  "Video đang được lưu, vui lòng thử lại sau",
  "Không có video cho sự kiện này",
  "Không tìm thấy video",
  "Không thể tạo liên kết xem video",
  "Vui lòng đăng nhập",
  "Phiên đăng nhập đã hết hạn",
  "Yêu cầu không hợp lệ",
])

const statusMessages = new Map([
  [401, SESSION_EXPIRED_MESSAGE],
  [403, "Bạn không có quyền thực hiện thao tác này."],
  [404, "Không tìm thấy camera hoặc nội dung được yêu cầu."],
  [409, "Camera hoặc video chưa sẵn sàng. Vui lòng thử lại."],
  [410, "Video đã hết hạn lưu trữ"],
  [413, "Yêu cầu quá lớn. Vui lòng kiểm tra thông tin đã nhập."],
  [422, "Thông tin camera không hợp lệ. Vui lòng kiểm tra và thử lại."],
  [502, "Không thể kết nối camera. Vui lòng kiểm tra nguồn phát."],
  [503, "Dịch vụ camera chưa sẵn sàng. Vui lòng thử lại sau."],
  [
    504,
    "Quá thời gian chờ mở camera. Kiểm tra kết nối mạng và ứng dụng phát luồng.",
  ],
])

export async function readCameraError(
  response: Response,
  field: "detail" | "error",
  fallback = "Dịch vụ camera gặp lỗi. Vui lòng thử lại."
) {
  const body = await response.json().catch(() => null)
  const message: unknown = body?.[field]
  if (typeof message === "string" && cameraMessages.has(message)) return message
  return statusMessages.get(response.status) ?? fallback
}
import { SESSION_EXPIRED_MESSAGE } from "@/lib/utils/error-message"
