import type { Metadata } from "next"
import DashboardContainerPage from "@/src/components/pages/Dashboard/page"

export const metadata: Metadata = {
  title: "Tổng quan",
  robots: { index: false, follow: false },
}

export default function Page() {
  return <DashboardContainerPage />
}
