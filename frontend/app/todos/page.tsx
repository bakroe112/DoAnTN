import type { Metadata } from "next"
import { Suspense } from "react"
import TodosPage from "@/src/components/pages/Todos/page"
import { PageLoading } from "@/src/components/ui/resource-state"

export const metadata: Metadata = {
  title: "Công việc",
  description: "Quản lý công việc cá nhân và lịch hẹn người cao tuổi",
  robots: { index: false, follow: false },
}

export default function Page() {
  return (
    <Suspense fallback={<PageLoading />}>
      <TodosPage />
    </Suspense>
  )
}
