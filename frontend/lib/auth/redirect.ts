import { DASHBOARD_PATH } from "./application-access"

//  Keep authentication return paths on this application.
export function safeRedirect(value: string | null | undefined): string {
  if (
    typeof value !== "string" ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u001f\u007f]/.test(value)
  )
    return DASHBOARD_PATH
  try {
    const url = new URL(value, "https://eldercare.invalid")
    if (url.origin !== "https://eldercare.invalid" || url.pathname.startsWith("//")) return DASHBOARD_PATH
    const pathname = url.pathname === "/" ? DASHBOARD_PATH : url.pathname
    return `${pathname}${url.search}${url.hash}`
  } catch {
    return DASHBOARD_PATH
  }
}

export function authLink(mode: "signin" | "signup" | "forgot-password" | "reset-password", redirect: string) {
  return `/auth/${mode}?${new URLSearchParams({ redirect: safeRedirect(redirect) })}`
}
