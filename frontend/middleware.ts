import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"
import { SESSION_EXPIRED_MESSAGE } from "@/lib/utils/error-message"

//  Routes khong can auth
const PUBLIC_PATHS = ["/auth/signin", "/auth/signup", "/auth/callback"]
//  Routes cho phep xem khong can auth (nhung accept can auth)
const INVITATION_PREFIX = "/invitation/"

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === "/sw.js") return NextResponse.next()
  if (pathname === "/api/chat") return NextResponse.next()

  //  Cho phep public routes
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  //  Cho phep xem trang invitation khong can auth
  if (pathname.startsWith(INVITATION_PREFIX)) {
    return NextResponse.next()
  }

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
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    }
  )

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    const redirectUrl = request.nextUrl.clone()
    redirectUrl.pathname = "/auth/signin"
    redirectUrl.search = ""
    redirectUrl.searchParams.set("redirect", pathname + request.nextUrl.search)
    const unauthorized = pathname.startsWith("/api/")
      ? NextResponse.json({ error: SESSION_EXPIRED_MESSAGE }, { status: 401 })
      : NextResponse.redirect(redirectUrl)
    response.cookies
      .getAll()
      .forEach((cookie) => unauthorized.cookies.set(cookie))
    return unauthorized
  }

  return response
}

export const config = {
  matcher: [
    //  Tat ca routes tru static files va api
    "/((?!_next/static|_next/image|favicon.ico|pdfjs/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|onnx|wasm)$).*)",
  ],
}
