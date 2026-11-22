import { proxyCamera } from "@/lib/server/camera-proxy"

export const runtime = "nodejs"

export async function GET(request: Request, context: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await context.params
  return proxyCamera(request, `camera-events/${eventId}/video`)
}
