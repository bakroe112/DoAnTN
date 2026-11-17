import type { Metadata } from "next"
import CameraCheckPage from "@/src/components/cameras/CameraCheckPage"

export const metadata: Metadata = {
  title: "Camera Check - ElderCare AI",
  robots: { index: false, follow: false },
}

export default function Page() {
  return <CameraCheckPage />
}
