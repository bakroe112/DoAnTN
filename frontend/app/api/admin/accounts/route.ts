import { createClient as createAdminClient } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/server"

export const runtime = "nodejs"

export async function POST(request: Request) {
  const headers = { "Cache-Control": "no-store" }
  const fail = (error: string, status: number) => Response.json({ error }, { status, headers })
  try {
    const origin = new URL(request.headers.get("origin") ?? "")
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host")
    if (!["http:", "https:"].includes(origin.protocol) || origin.host !== host) return fail("Yêu cầu không hợp lệ", 403)
  } catch {
    return fail("Yêu cầu không hợp lệ", 403)
  }
  if (!request.headers.get("content-type")?.startsWith("application/json")) return fail("Dữ liệu không hợp lệ", 400)
  try {
    const client = await createClient()
    const {
      data: { user },
      error,
    } = await client.auth.getUser()
    if (error || !user) return fail("Vui lòng đăng nhập", 401)
    const identity = await client.rpc("community_identity")
    if (identity.error || !identity.data?.is_admin || !identity.data?.active)
      return fail("Chỉ admin được tạo tài khoản", 403)
    const reader = request.body?.getReader()
    if (!reader) return fail("Dữ liệu không hợp lệ", 400)
    let size = 0
    const chunks: Uint8Array[] = []
    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        size += value.byteLength
        if (size > 8192) {
          await reader.cancel()
          return fail("Dữ liệu quá lớn", 413)
        }
        chunks.push(value)
      }
    } finally {
      reader.releaseLock()
    }
    const raw = Buffer.concat(chunks)
    let body
    try {
      body = JSON.parse(raw.toString("utf8"))
    } catch {
      return fail("Dữ liệu không hợp lệ", 400)
    }
    const { name, email, password, role } = body ?? {}
    if (
      typeof name !== "string" ||
      !name.trim() ||
      name.length > 200 ||
      typeof email !== "string" ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== "string" ||
      password.length < 8 ||
      password.length > 128 ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password) ||
      !["owner", "caregiver"].includes(role)
    )
      return fail("Kiểm tra tên, email, loại tài khoản và mật khẩu (8 ký tự, chữ hoa, chữ số).", 400)
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY
    if (!key) return fail("Chức năng tạo tài khoản chưa được cấu hình trên máy chủ.", 503)
    const admin = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    })
    const result = await admin.auth.admin.createUser({
      email: email.trim(),
      password,
      email_confirm: true,
      user_metadata: { full_name: name.trim(), account_role: role },
    })
    if (result.error) return fail("Không thể tạo tài khoản. Kiểm tra email đã tồn tại hoặc cấu hình xác thực.", 400)
    return Response.json({ id: result.data.user.id }, { status: 201, headers })
  } catch {
    return fail("Không thể tạo tài khoản. Vui lòng thử lại.", 503)
  }
}
