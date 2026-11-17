import { proxyCamera } from "@/lib/server/camera-proxy"

export const runtime = "nodejs"
export const GET = (request: Request) => proxyCamera(request, "cameras")
export const POST = GET
