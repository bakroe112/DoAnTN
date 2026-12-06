import MedicationsPage from "@/src/components/pages/Medications/page"
import { LoadingState } from "@/src/components/ui/resource-state"
import { Metadata } from "next"
import { Suspense } from "react"

export const metadata: Metadata = {
  title: "Quản lý thuốc - ElderCare AI",
  description: "Quản lý và theo dõi thuốc cho người cao tuổi",
  robots: {
    index: false,
    follow: false,
  },
}

export default function Page() {
  return (
    <Suspense fallback={<LoadingState className="p-6">Đang tải lịch uống thuốc</LoadingState>}>
      <MedicationsPage />
    </Suspense>
  )
}
