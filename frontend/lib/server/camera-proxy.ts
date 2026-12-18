import { createClient } from "@/lib/supabase/server"
import { readCameraError } from "@/lib/cameras/errors"

const SAFE_PATH = /^(?:cameras(?:\/(?:test|[0-9a-f-]{36}(?:\/(?:webrtc|detections|frame))?))?|camera-events(?:\/[0-9a-f-]{36}\/video)?)$/i

function sameOrigin(request: Request) {
  const origin = request.headers.get("origin")
  if (!origin) return true
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? new URL(request.url).host
  try {
    const parsed = new URL(origin)
    return ["http:", "https:"].includes(parsed.protocol) && parsed.host === host
  } catch { return false }
}

export async function proxyCamera(request: Request, path: string): Promise<Response> {
  if (!SAFE_PATH.test(path)) return Response.json({ error: "Không tìm thấy API" }, { status: 404 })
  if (!["GET", "HEAD"].includes(request.method) && !sameOrigin(request)) {
    return Response.json({ error: "Yêu cầu không hợp lệ" }, { status: 403 })
  }
  try {
    const supabase = await createClient()
    const { data: { user }, error } = await supabase.auth.getUser()
    if (error || !user) return Response.json({ error: "Vui lòng đăng nhập" }, { status: 401 })
    const identity = await supabase.rpc("community_identity")
    if (identity.error || !identity.data?.active) return Response.json({ error: "Tài khoản không hoạt động" }, { status: 403 })
    const { data: { session } } = await supabase.auth.getSession()
    if (!session) return Response.json({ error: "Phiên đăng nhập đã hết hạn" }, { status: 401 })
    const backend = process.env.CAMERA_API_URL
    if (!backend) return Response.json({ error: "Dịch vụ camera chưa sẵn sàng. Vui lòng thử lại sau." }, { status: 503 })
    const target = new URL(`${backend.replace(/\/$/, "")}/api/${path}`)
    const groupId = new URL(request.url).searchParams.get("group_id")
    if (groupId) target.searchParams.set("group_id", groupId)
    const body = ["GET", "HEAD"].includes(request.method) ? undefined : await request.text()
    if (body && new TextEncoder().encode(body).length > 65536) {
      return Response.json({ error: "Yêu cầu quá lớn" }, { status: 413 })
    }
    const isFrame = path.endsWith("/frame")
    const timeout = AbortSignal.timeout(isFrame ? 50000 : 30000)
    const upstream = await fetch(target, {
      method: request.method, body, cache: "no-store", signal: AbortSignal.any([request.signal, timeout]),
      headers: { Authorization: `Bearer ${session.access_token}`,
        Accept: request.headers.get("accept") ?? "*/*",
        "Content-Type": request.headers.get("content-type") ?? "application/json" },
    })
    if (!upstream.ok) {
      return Response.json({ error: await readCameraError(upstream, "detail") },
        { status: upstream.status, headers: { "Cache-Control": "no-store" } })
    }
    return new Response(upstream.status === 204 ? null : upstream.body, {
      status: upstream.status,
      headers: { "Content-Type": upstream.headers.get("content-type") ?? "application/json",
        "Cache-Control": isFrame ? "no-store, no-transform" : "no-store" },
    })
  } catch {
    return Response.json({ error: "Dịch vụ camera chưa sẵn sàng. Vui lòng thử lại sau." }, { status: 503 })
  }
}
