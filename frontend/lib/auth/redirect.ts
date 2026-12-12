import { DASHBOARD_PATH } from "./application-access"

//  Keep authentication return paths on this application.
export function safeRedirect(value: string | null | undefined): string {
  if (
    !value?.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u001f\u007f]/.test(value)
  )
    return DASHBOARD_PATH
  try {
    const url = new URL(value, "https://eldercare.invalid")
    if (url.origin !== "https://eldercare.invalid") return DASHBOARD_PATH
    const pathname = url.pathname === "/" ? DASHBOARD_PATH : url.pathname
    return `${pathname}${url.search}${url.hash}`
  } catch {
    return DASHBOARD_PATH
  }
}

export function authLink(mode: "signin" | "signup", redirect: string) {
  return `/auth/${mode}?${new URLSearchParams({ redirect: safeRedirect(redirect) })}`
}
