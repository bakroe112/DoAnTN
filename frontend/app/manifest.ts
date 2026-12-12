import type { MetadataRoute } from "next"
import { SITE_NAME } from "@/lib/brand"
import { DASHBOARD_PATH } from "@/lib/auth/application-access"

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: SITE_NAME,
    short_name: SITE_NAME,
    description: "Theo dõi và hỗ trợ chăm sóc người cao tuổi",
    lang: "vi",
    start_url: DASHBOARD_PATH,
    scope: "/",
    display: "standalone",
    background_color: "#f7f6f3",
    theme_color: "#876321",
    icons: [
      {
        src: "/icons/eldercare-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/eldercare-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/eldercare-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  }
}
