import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { NextResponse, type NextRequest } from "next/server"

//  Routes khong can auth
const PUBLIC_PATHS = ["/auth/signin", "/auth/signup", "/auth/callback"]
//  Routes cho phep xem khong can auth (nhung accept can auth)
const INVITATION_PREFIX = "/invitation/"

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  //  Cho phep public routes
  if (PUBLIC_PATHS.some((p) => pathname.startsWith(p))) {
    return NextResponse.next()
  }

  //  Cho phep xem trang invitation khong can auth
  if (pathname.startsWith(INVITATION_PREFIX)) {
    return NextResponse.next()
  }

  //  Kiem tra auth
  const cookieStore = await cookies()
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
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
    redirectUrl.searchParams.set("redirect", pathname)
    return NextResponse.redirect(redirectUrl)
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    //  Tat ca routes tru static files va api
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|onnx|wasm)$).*)",
  ],
}
