import ElderlyContainerPage from "@/src/components/pages/Elderly/page"
import { Metadata } from "next"
import { Suspense } from "react"

export const metadata: Metadata = {
  title: "Nguoi cao tuoi",
  robots: { index: false, follow: false },
}

export default function Page() {
  return (
    <Suspense>
      <ElderlyContainerPage />
    </Suspense>
  )
}
