import type { Metadata } from "next"
import { SITE_NAME } from "@/lib/brand"
import { HomePage } from "@/src/components/home/HomePage"

const title = "Chăm sóc người cao tuổi cùng gia đình"
const description =
  "Khám phá cách Hestia giúp gia đình theo dõi lịch chăm sóc, lịch uống thuốc và phối hợp với người chăm sóc."
export const metadata: Metadata = {
  title,
  description,
  openGraph: {
    title,
    description,
    siteName: SITE_NAME,
    locale: "vi_VN",
    type: "website",
  },
  other: {
    "page-type": "software",
    "site-kind": "software",
  },
}

export default function Page() {
  return <HomePage />
}
