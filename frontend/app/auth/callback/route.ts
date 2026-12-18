import { cookies } from "next/headers"
import type { NextRequest } from "next/server"
import { authLink, safeRedirect } from "@/lib/auth/redirect"
import { isRecentRecovery, RECOVERY_COOKIE, RECOVERY_MAX_AGE } from "@/lib/auth/password-recovery"
import { createClient } from "@/lib/supabase/server"

function redirectTo(location: string) {
  return new Response(null, {
    status: 303,
    headers: { Location: location, "Cache-Control": "no-store" },
  })
}

export async function GET(request: NextRequest) {
  const { searchParams, protocol } = request.nextUrl
  const code = searchParams.get("code")
  const next = safeRedirect(searchParams.get("next"))
  const recovery = searchParams.get("flow") === "recovery"

  if (code) {
    const supabase = await createClient()
    const { data, error } = await supabase.auth.exchangeCodeForSession(code)

    if (!error) {
      if (!recovery) {
        return redirectTo(next)
      }
      const { data: verified } = await supabase.auth.getClaims(data.session.access_token)
      if (verified?.claims.session_id && isRecentRecovery(verified.claims.amr)) {
        const cookieStore = await cookies()
        cookieStore.set(RECOVERY_COOKIE, verified.claims.session_id, {
          httpOnly: true,
          sameSite: "lax",
          secure: protocol === "https:",
          path: "/",
          maxAge: RECOVERY_MAX_AGE,
        })
        return redirectTo(authLink("reset-password", next))
      }
    }
  }

  if (recovery) {
    return redirectTo(`${authLink("forgot-password", next)}&error=recovery_failed`)
  }
  return redirectTo(`${authLink("signin", next)}&error=auth_callback_failed`)
}
