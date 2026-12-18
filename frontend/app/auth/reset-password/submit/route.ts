import { cookies } from "next/headers"
import { passwordChecks, passwordError } from "@/lib/auth/password"
import { isRecentRecovery, RECOVERY_COOKIE, RECOVERY_EXPIRED } from "@/lib/auth/password-recovery"
import { createClient } from "@/lib/supabase/server"

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") {
    return new Response(null, { status: 415 })
  }
  const cookieStore = await cookies()
  const sessionId = cookieStore.get(RECOVERY_COOKIE)?.value
  if (!sessionId) return Response.json({ error: RECOVERY_EXPIRED }, { status: 401 })

  const supabase = await createClient()
  const { data } = await supabase.auth.getClaims()
  if (data?.claims.session_id !== sessionId || !isRecentRecovery(data.claims.amr)) {
    return Response.json({ error: RECOVERY_EXPIRED }, { status: 401 })
  }
  const payload = await request.json().catch(() => null)
  const password: unknown = payload?.password
  if (typeof password !== "string" || !passwordChecks(password).every(([valid]) => valid)) {
    return Response.json({ error: "Mật khẩu chưa đáp ứng yêu cầu." }, { status: 400 })
  }

  const { error } = await supabase.auth.updateUser({ password })
  if (error) {
    const status = error.status && error.status >= 400 ? error.status : 502
    return Response.json({ error: passwordError(error, "update") }, { status })
  }

  cookieStore.delete(RECOVERY_COOKIE)
  await supabase.auth.signOut({ scope: "local" })
  return new Response(null, { status: 204 })
}
