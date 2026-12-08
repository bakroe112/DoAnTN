import {
  AiChat02Icon,
  BookOpen01Icon,
  LinkSquare02Icon,
  Mail01Icon,
  Message01Icon,
  News01Icon,
  PencilEdit02Icon,
  Search01Icon,
  Shield01Icon,
  Task01Icon,
  Time01Icon,
  UserAdd01Icon,
  UserEdit01Icon,
  UserGroupIcon,
  Wallet01Icon,
} from "@hugeicons/core-free-icons"
import type { AccountRole } from "@/lib/types/caregiver"

export type GuideStep = {
  id: string
  title: string
  description: string
  icon: typeof BookOpen01Icon
  scene: readonly [screen: string, action: string, result: string]
}

export const guideRoles = { owner: "Owner", caregiver: "Caregiver" } as const

export const sharedFeatures = [
  { title: "Chatbot", description: "Hỏi trợ lý AI về thông tin chăm sóc.", icon: AiChat02Icon },
  { title: "Thanh toán", description: "Theo dõi khoản thanh toán và tiền công trong nhóm.", icon: Wallet01Icon },
  { title: "Tin nhắn", description: "Trao đổi qua tin nhắn riêng hoặc trong nhóm chăm sóc.", icon: Message01Icon },
  { title: "Công việc", description: "Xem lịch, việc được giao và cập nhật tiến độ.", icon: Task01Icon },
]

const sharedStep: GuideStep = {
  id: "features",
  title: "Các tiện ích hằng ngày",
  description: "Mở các mục này từ thanh điều hướng khi cần.",
  icon: BookOpen01Icon,
  scene: ["Hestia", "Công cụ chăm sóc", "Chatbot · Thanh toán · Tin nhắn · Công việc"],
}

export const guideSteps: Record<AccountRole, readonly GuideStep[]> = {
  owner: [
    {
      id: "create-group",
      title: "Tạo nhóm chăm sóc",
      description: "Mở Nhóm chăm sóc, chọn Tạo nhóm chăm sóc, nhập tên nhóm rồi xác nhận. Đây là nơi bạn quản lý hồ sơ và thành viên.",
      icon: UserGroupIcon,
      scene: ["Nhóm chăm sóc", "Tạo nhóm", "Nhóm đã sẵn sàng"],
    },
    {
      id: "add-elder",
      title: "Thêm người cao tuổi",
      description: "Mở Người cao tuổi, chọn nhóm vừa tạo và bấm Thêm người cao tuổi. Điền thông tin hồ sơ rồi lưu.",
      icon: UserAdd01Icon,
      scene: ["Người cao tuổi", "Thêm hồ sơ", "Hồ sơ đã được lưu"],
    },
    {
      id: "find-caregiver",
      title: "Tìm Caregiver trên bảng tin",
      description: "Trong Bảng tin, lọc bài Giới thiệu kỹ năng hoặc mở Tìm người chăm sóc để xem hồ sơ. Chọn Nhắn tin trao đổi để thống nhất lịch và công việc.",
      icon: Search01Icon,
      scene: ["Bảng tin", "Tìm người chăm sóc", "Nhắn tin trao đổi"],
    },
    {
      id: "invite",
      title: "Mời Caregiver vào nhóm",
      description: "Khi đã thống nhất, mở Nhóm chăm sóc, nhập email đăng ký của Caregiver ở Mời thành viên rồi bấm Mời. Gửi liên kết đã tạo để họ chấp nhận.",
      icon: Mail01Icon,
      scene: ["Nhóm chăm sóc", "Mời thành viên", "Chia sẻ liên kết mời"],
    },
    {
      id: "assign",
      title: "Phân công người cao tuổi",
      description: "Sau khi Caregiver vào nhóm, mở mục Thành viên và chọn Phân công chăm sóc. Chọn người cao tuổi và Caregiver phụ trách, rồi lưu.",
      icon: LinkSquare02Icon,
      scene: ["Thành viên", "Phân công chăm sóc", "Đã có người phụ trách"],
    },
    {
      id: "permissions",
      title: "Cấp quyền cho Caregiver",
      description: "Trong danh sách Thành viên, mở Quyền chăm sóc của Caregiver. Bật quyền sửa hồ sơ sức khỏe hoặc quản lý thuốc theo nhu cầu rồi chọn Lưu quyền.",
      icon: Shield01Icon,
      scene: ["Thành viên", "Quyền chăm sóc", "Lưu quyền"],
    },
    sharedStep,
  ],
  caregiver: [
    {
      id: "introduce",
      title: "Đăng bài giới thiệu",
      description: "Mở Bảng tin, chọn Viết bài mới và loại bài Giới thiệu kỹ năng. Nêu kinh nghiệm, khu vực và lịch có thể nhận chăm sóc, rồi gửi duyệt.",
      icon: PencilEdit02Icon,
      scene: ["Bảng tin", "Viết bài mới", "Gửi duyệt bài giới thiệu"],
    },
    {
      id: "find-work",
      title: "Tìm gia đình cần chăm sóc",
      description: "Lọc Tìm người chăm sóc trong mục Loại bài của Bảng tin. Mở bài phù hợp và chọn Nhắn tin trao đổi để thống nhất công việc với Owner.",
      icon: News01Icon,
      scene: ["Bảng tin", "Tìm người chăm sóc", "Nhắn tin trao đổi"],
    },
    {
      id: "join",
      title: "Gửi email để vào nhóm",
      description: "Khi đã thống nhất, gửi email dùng để đăng ký Hestia cho Owner qua tin nhắn. Mở liên kết Owner gửi lại và chấp nhận lời mời vào nhóm.",
      icon: Mail01Icon,
      scene: ["Tin nhắn riêng", "Gửi email đăng ký", "Chấp nhận lời mời"],
    },
    {
      id: "wait",
      title: "Đợi phân công và cấp quyền",
      description: "Sau khi vào nhóm, chờ Owner phân người cao tuổi mà bạn phụ trách và cấp quyền chăm sóc cần thiết. Bạn có thể kiểm tra nhóm trong mục Nhóm chăm sóc.",
      icon: Time01Icon,
      scene: ["Nhóm chăm sóc", "Chờ phân công", "Chờ cấp quyền chăm sóc"],
    },
    {
      id: "update-care",
      title: "Cập nhật thông tin chăm sóc",
      description: "Mở Người cao tuổi và chọn hồ sơ cần cập nhật. Tùy quyền Owner cấp, bạn có thể bổ sung hoặc sửa thông tin sức khỏe, thêm thuốc và cập nhật kế hoạch dùng.",
      icon: UserEdit01Icon,
      scene: ["Người cao tuổi", "Hồ sơ sức khỏe và thuốc", "Cập nhật theo quyền được cấp"],
    },
    sharedStep,
  ],
}
