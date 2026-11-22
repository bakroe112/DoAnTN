import type { Metadata } from "next"
import { Suspense } from "react"
import CameraCheckPage from "@/src/components/cameras/CameraCheckPage"
import { PageLoading } from "@/src/components/ui/resource-state"

export const metadata: Metadata = {
  title: "Camera Check - ElderCare AI",
  robots: { index: false, follow: false },
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <CameraCheckPage />
    </Suspense>
  )
}
