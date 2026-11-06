//  Keep authentication return paths on this application.
export function safeRedirect(value: string | null | undefined): string {
  if (
    !value?.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u001f\u007f]/.test(value)
  )
    return "/"
  try {
    const url = new URL(value, "https://eldercare.invalid")
    return url.origin === "https://eldercare.invalid"
      ? `${url.pathname}${url.search}${url.hash}`
      : "/"
  } catch {
    return "/"
  }
}

export function authLink(mode: "signin" | "signup", redirect: string) {
  return `/auth/${mode}?${new URLSearchParams({ redirect: safeRedirect(redirect) })}`
}
