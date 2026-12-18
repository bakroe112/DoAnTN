import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { SESSION_EXPIRED_MESSAGE } from "@/lib/utils/error-message"
import { workspaceApiAllowed, workspaceRedirect } from "@/lib/auth/application-access"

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
  if (pathname === "/" || PUBLIC_PWA_FILES.has(pathname)) return NextResponse.next()

  //  Cho phep public routes
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  //  Cho phep xem trang invitation khong can auth
  const invitation = pathname.startsWith(INVITATION_PREFIX)

  //  Kiem tra auth
  let response = NextResponse.next({ request })
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    if (invitation) return response
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = "/auth/signin"
    redirectUrl.search = ""
    redirectUrl.searchParams.set("redirect", pathname + request.nextUrl.search)
    const unauthorized = pathname.startsWith("/api/")
      ? NextResponse.json({ error: SESSION_EXPIRED_MESSAGE }, { status: 401 })
      : NextResponse.redirect(redirectUrl)
    response.cookies.getAll().forEach((cookie) => unauthorized.cookies.set(cookie))
    return unauthorized
  }

  const identity = await supabase.rpc("community_identity")
  if (identity.data?.active === false || identity.error?.code === "42501") {
    const blocked = pathname.startsWith("/api/")
      ? NextResponse.json({ error: "Tài khoản đã bị khóa" }, { status: 403 })
      : NextResponse.redirect(new URL("/auth/blocked", request.url))
    response.cookies.getAll().forEach((cookie) => blocked.cookies.set(cookie))
    return blocked
  }
  if (identity.error)
    return NextResponse.json({ error: "Không thể xác nhận quyền truy cập. Vui lòng thử lại." }, { status: 503 })
  const isAdmin = identity.data?.is_admin === true
  if (pathname.startsWith("/api/")) {
    if (!workspaceApiAllowed(pathname, isAdmin)) {
      const denied = NextResponse.json({ error: "Chức năng không thuộc vai trò tài khoản của bạn." }, { status: 403 })
      response.cookies.getAll().forEach((cookie) => denied.cookies.set(cookie))
      return denied
    }
  } else {
    const destination = workspaceRedirect(pathname, isAdmin)
    if (destination) {
      const redirected = NextResponse.redirect(new URL(destination, request.url))
      response.cookies.getAll().forEach((cookie) => redirected.cookies.set(cookie))
      return redirected
    }
  }
  return response
}

export const config = {
  matcher: [
    //  Tat ca routes tru static files va api
    "/((?!_next/static|_next/image|favicon.ico|pdfjs/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
}
