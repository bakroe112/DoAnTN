import { proxyCamera } from "@/lib/server/camera-proxy"

export const runtime = "nodejs"

async function handle(request: Request, context: { params: Promise<{ path: string[] }> }) {
  const { path } = await context.params
  return proxyCamera(request, `cameras/${path.join("/")}`)
}

export { handle as GET, handle as POST, handle as PATCH, handle as DELETE }
