import { ADMIN_DASHBOARD_PATH, ADMIN_PAGES, DASHBOARD_PATH } from "@/lib/auth/application-access"

type NavigationLink = { label: string; href: string }
type NavigationGroup = { label: string; items: readonly NavigationLink[] }
type NavigationItem = NavigationLink | NavigationGroup
export type NavigationDirection = "forward" | "backward"

export const WORKSPACE_NAVIGATION_ID = "workspace-navigation"

export const USER_NAVIGATION: readonly NavigationItem[] = [
  { label: "Tổng quan", href: DASHBOARD_PATH },
  { label: "Công việc", href: "/todos" },
  { label: "Người cao tuổi", href: "/elderly" },
  { label: "Quản lý thuốc", href: "/medications" },
  { label: "Camera", href: "/camera-check" },
  {
    label: "Kết nối chăm sóc",
    items: [
      { label: "Bảng tin", href: "/community" },
      { label: "Tìm người chăm sóc", href: "/caregivers" },
    ],
  },
  {
    label: "Nhóm và trao đổi",
    items: [
      { label: "Nhóm chăm sóc", href: "/care-group" },
      { label: "Tin nhắn", href: "/messages" },
      { label: "Chatbot", href: "/chat" },
      { label: "Thanh toán", href: "/billing-payroll" },
    ],
  },
  { label: "Tài khoản", href: "/account" },
]

export const ADMIN_NAVIGATION: readonly NavigationItem[] = [
  { label: "Tổng quan", href: ADMIN_DASHBOARD_PATH },
  { label: "Duyệt nội dung", href: ADMIN_PAGES.content },
  { label: "Tài khoản", href: ADMIN_PAGES.accounts },
  { label: "Báo cáo vi phạm", href: ADMIN_PAGES.reports },
  { label: "Tin nhắn quản trị", href: ADMIN_PAGES.messages },
  { label: "Yêu cầu hỗ trợ", href: ADMIN_PAGES.support },
  { label: "Tài khoản của tôi", href: "/account" },
]

export function activeNavigationHref(
  pathname: string,
  navigation: readonly NavigationItem[]
) {
  const activePath = pathname === "/admin/new" ? ADMIN_PAGES.content : pathname
  return navigation
    .flatMap((item) => "items" in item ? item.items : [item])
    .filter(({ href }) => activePath === href || (href !== "/" && activePath.startsWith(`${href}/`)))
    .sort((first, second) => second.href.length - first.href.length)[0]?.href
}

export function navigationDirection(
  from: string,
  to: string,
  navigation: readonly NavigationItem[]
): NavigationDirection {
  const links = navigation.flatMap((item) => "items" in item ? item.items : [item])
  const position = (path: string) => {
    const href = activeNavigationHref(path, navigation)
    return links.findIndex((link) => link.href === href)
  }
  return position(to) < position(from) ? "backward" : "forward"
}
