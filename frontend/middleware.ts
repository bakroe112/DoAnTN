import { createServerClient } from "@supabase/ssr"
import { isAuthRetryableFetchError } from "@supabase/supabase-js"
import { NextResponse, type NextRequest } from "next/server"
import { SESSION_EXPIRED_MESSAGE } from "@/lib/utils/error-message"
import { DASHBOARD_PATH, workspaceApiAllowed, workspaceRedirect } from "@/lib/auth/application-access"

//  Routes khong can auth
const PUBLIC_PATHS = [
  "/auth/signin", "/auth/signup", "/auth/callback", "/auth/blocked",
  "/auth/forgot-password", "/auth/reset-password",
]
const PUBLIC_PWA_FILES = new Set([
  "/sw.js",
  "/manifest.webmanifest",
  "/.well-known/assetlinks.json",
])
//  Routes cho phep xem khong can auth (nhung accept can auth)
const INVITATION_PREFIX = "/invitation/"

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (PUBLIC_PWA_FILES.has(pathname)) return NextResponse.next()

  //  Cho phep public routes
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  const home = pathname === "/"
  const invitation = pathname.startsWith(INVITATION_PREFIX)

  //  Kiem tra auth
  let response = NextResponse.next({ request })
  const sessionHeaders = new Headers()
  if (home) sessionHeaders.set("Cache-Control", "private, no-store")

  function finish(result = response) {
    if (result !== response) {
      response.cookies.getAll().forEach((cookie) => result.cookies.set(cookie))
    }
    sessionHeaders.forEach((value, name) => result.headers.set(name, value))
    return result
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
          Object.entries(headers).forEach(([name, value]) => sessionHeaders.set(name, value))
        },
      },
    }
  )

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (isAuthRetryableFetchError(authError)) {
    return finish(NextResponse.json({ error: "Không thể xác nhận phiên đăng nhập. Vui lòng thử lại." }, { status: 503 }))
  }

  if (!user) {
    if (home || invitation) return finish()
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = "/auth/signin"
    redirectUrl.search = ""
    redirectUrl.searchParams.set("redirect", pathname + request.nextUrl.search)
    const unauthorized = pathname.startsWith("/api/")
      ? NextResponse.json({ error: SESSION_EXPIRED_MESSAGE }, { status: 401 })
      : NextResponse.redirect(redirectUrl)
    return finish(unauthorized)
  }

  const identity = await supabase.rpc("community_identity")
  if (identity.data?.active === false || identity.error?.code === "42501") {
    const blocked = pathname.startsWith("/api/")
      ? NextResponse.json({ error: "Tài khoản đã bị khóa" }, { status: 403 })
      : NextResponse.redirect(new URL("/auth/blocked", request.url))
    return finish(blocked)
  }
  if (identity.error)
    return finish(NextResponse.json({ error: "Không thể xác nhận quyền truy cập. Vui lòng thử lại." }, { status: 503 }))
  const isAdmin = identity.data?.is_admin === true
  if (pathname.startsWith("/api/")) {
    if (!workspaceApiAllowed(pathname, isAdmin)) {
      const denied = NextResponse.json({ error: "Chức năng không thuộc vai trò tài khoản của bạn." }, { status: 403 })
      return finish(denied)
    }
  } else {
    const destination = workspaceRedirect(pathname, isAdmin) ?? (home ? DASHBOARD_PATH : null)
    if (destination) {
      return finish(NextResponse.redirect(new URL(destination, request.url)))
    }
  }
  return finish()
}

export const config = {
  matcher: [
    //  Tat ca routes tru static files va api
    "/((?!_next/static|_next/image|favicon.ico|pdfjs/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
