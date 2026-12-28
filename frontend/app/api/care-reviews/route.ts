import { createClient as createAdminClient } from "@supabase/supabase-js"
import { createClient } from "@/lib/supabase/server"
import { EVIDENCE_BUCKET, EVIDENCE_LIMIT, matchesEvidence } from "@/lib/community/care-evidence"

const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const pathPattern = /^[0-9a-f-]{36}\/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/
const headers = { "Cache-Control": "no-store" }

export async function POST(request: Request) {
  const fail = (error: string, status: number) => Response.json({ error }, { status, headers })
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host")
  let origin: URL
  try { origin = new URL(request.headers.get("origin") ?? "") }
  catch { return fail("Yêu cầu không hợp lệ.", 403) }
  if (origin.host !== host || !["http:", "https:"].includes(origin.protocol))
    return fail("Yêu cầu không hợp lệ.", 403)
  const reader = request.body?.getReader()
  if (!reader || !request.headers.get("content-type")?.startsWith("application/json"))
    return fail("Dữ liệu không hợp lệ.", 400)
  const decoder = new TextDecoder()
  let raw = ""
  let bytesRead = 0
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      bytesRead += value.byteLength
      if (bytesRead > 16_384) {
        await reader.cancel()
        return fail("Dữ liệu quá lớn.", 413)
      }
      raw += decoder.decode(value, { stream: true })
    }
  } finally { reader.releaseLock() }
  let input
  try { input = JSON.parse(raw + decoder.decode()) }
  catch { return fail("Dữ liệu không hợp lệ.", 400) }
  const { peer, stars, body, paths } = input ?? {}
  if (typeof peer !== "string" || !uuid.test(peer) || !Number.isInteger(stars) || stars < 1 || stars > 5
    || typeof body !== "string" || body.length > 2000 || !Array.isArray(paths) || paths.length > 3
    || new Set(paths).size !== paths.length || !paths.every((p) => typeof p === "string" && pathPattern.test(p)))
    return fail("Kiểm tra số sao, nhận xét và tệp đính kèm.", 400)
  const client = await createClient()
  const { data: { user } } = await client.auth.getUser()
  if (!user) return fail("Vui lòng đăng nhập.", 401)
  const permission = await client.rpc("care_feedback_permissions", { peer })
  if (permission.error || !permission.data?.canRate || !paths.every((p) => p.startsWith(user.id + "/")))
    return fail("Bạn không có quyền đánh giá người chăm sóc này.", 403)
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!key) return fail("Máy chủ chưa được cấu hình để lưu đánh giá.", 503)
  const storage = client.storage.from(EVIDENCE_BUCKET)
  const valid = await Promise.all(paths.map(async (path) => {
    const { data, error } = await storage.download(path)
    return !error && data.size > 0 && data.size <= EVIDENCE_LIMIT
      && matchesEvidence(new Uint8Array(await data.slice(0, 12).arrayBuffer()), path)
  }))
  if (valid.includes(false)) return fail("Không thể xác minh tệp. Hãy chọn lại tệp hợp lệ.", 400)
  const service = createAdminClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
  const result = await service.rpc("care_review_save", { actor: user.id, peer, stars, body, paths })
  if (result.error?.code === "42501") return fail("Bạn không thể sửa đánh giá đang được kiểm duyệt hoặc đã bị gỡ.", 403)
  if (result.error) return fail("Không thể lưu đánh giá. Vui lòng thử lại.", 400)
  return Response.json({ id: result.data }, { headers })
}
