import {
  CctvCameraIcon,
  Chat01Icon,
  BotIcon,
  DashboardSquare01Icon,
  Medicine02Icon,
  UserMultipleIcon,
  UserGroupIcon,
  CheckListIcon,
  Invoice01Icon,
} from "@hugeicons/core-free-icons"

export const USER_NAVIGATION = [
  {
    label: "Kết nối chăm sóc",
    items: [
      { label: "Bảng tin", icon: UserGroupIcon, href: "/community" },
      { label: "Tìm người chăm sóc", icon: UserMultipleIcon, href: "/caregivers" },
      { label: "Chat riêng", icon: Chat01Icon, href: "/messages/direct" },
    ],
  },
  {
    label: "Theo dõi chăm sóc",
    items: [
      { label: "Tổng quan", icon: DashboardSquare01Icon, href: "/" },
      { label: "Công việc", icon: CheckListIcon, href: "/todos" },
      { label: "Người cao tuổi", icon: UserMultipleIcon, href: "/elderly" },
      { label: "Quản lý thuốc", icon: Medicine02Icon, href: "/medications" },
      { label: "Camera", icon: CctvCameraIcon, href: "/camera-check" },
    ],
  },
  {
    label: "Nhóm và trao đổi",
    items: [
      { label: "Nhóm chăm sóc", icon: UserGroupIcon, href: "/care-group" },
      { label: "Tin nhắn", icon: Chat01Icon, href: "/messages" },
      { label: "Chatbot", icon: BotIcon, href: "/chat" },
      { label: "Thanh toán", icon: Invoice01Icon, href: "/billing-payroll" },
    ],
  },
]
export const ADMIN_NAVIGATION = [
  {
    label: "Quản trị hệ thống",
    items: [
      { label: "Duyệt nội dung", icon: CheckListIcon, href: "/admin" },
      { label: "Tài khoản", icon: UserMultipleIcon, href: "/admin/accounts" },
      { label: "Báo cáo vi phạm", icon: UserGroupIcon, href: "/admin/reports" },
    ],
  },
]
