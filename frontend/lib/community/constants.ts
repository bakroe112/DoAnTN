import type { CareCriteria, EntryKind, ReviewStatus } from "../types/community"

export const ENTRY_LABELS: Record<EntryKind, string> = {
  knowledge: "Chia sẻ kiến thức",
  request: "Tìm người chăm sóc",
  introduction: "Giới thiệu kỹ năng",
  profile: "Hồ sơ người chăm sóc",
}
export const STATUS_LABELS: Record<ReviewStatus, string> = {
  draft: "Bản nháp",
  pending: "Chờ duyệt",
  published: "Đã xuất bản",
  rejected: "Cần chỉnh sửa",
  hidden: "Đã ẩn",
  archived: "Đã lưu trữ",
}
export const CARE_SKILLS: Record<string, string> = {
  daily: "Hỗ trợ sinh hoạt",
  mobility: "Hỗ trợ di chuyển",
  hygiene: "Vệ sinh cá nhân",
  nutrition: "Chăm sóc dinh dưỡng",
  medication: "Hỗ trợ dùng thuốc",
  dementia: "Chăm sóc sa sút trí tuệ",
  rehabilitation: "Hỗ trợ phục hồi",
  overnight: "Chăm sóc ban đêm",
}
export const SHIFTS: Record<string, string> = {
  morning: "Sáng 06–12h",
  afternoon: "Chiều 12–18h",
  evening: "Tối 18–22h",
  night: "Đêm 22–06h hôm sau",
}
export const WEEKDAYS = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"]
//  Danh mục cấp tỉnh theo Quyết định 19/2025/QĐ-TTg.
export const CARE_REGIONS = [
  "Hà Nội",
  "Cao Bằng",
  "Tuyên Quang",
  "Điện Biên",
  "Lai Châu",
  "Sơn La",
  "Lào Cai",
  "Thái Nguyên",
  "Lạng Sơn",
  "Quảng Ninh",
  "Bắc Ninh",
  "Phú Thọ",
  "Hải Phòng",
  "Hưng Yên",
  "Ninh Bình",
  "Thanh Hóa",
  "Nghệ An",
  "Hà Tĩnh",
  "Quảng Trị",
  "Huế",
  "Đà Nẵng",
  "Quảng Ngãi",
  "Gia Lai",
  "Khánh Hòa",
  "Đắk Lắk",
  "Lâm Đồng",
  "Đồng Nai",
  "Hồ Chí Minh",
  "Tây Ninh",
  "Đồng Tháp",
  "Vĩnh Long",
  "An Giang",
  "Cần Thơ",
  "Cà Mau",
].sort(new Intl.Collator("vi").compare)

export function emptyCriteria(): CareCriteria {
  return {
    region: "", district: "", skills: [], years: 0, from: "", to: "", slots: [],
    dates_negotiable: false, schedule_negotiable: false, rate: 0, unit: "shift",
  }
}
export function displayTime(value: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date(value))
}
export function displayPrice(c: CareCriteria) {
  return `${new Intl.NumberFormat("vi-VN").format(c.rate)} đ/${c.unit === "hour" ? "giờ" : "ca"}`
}
