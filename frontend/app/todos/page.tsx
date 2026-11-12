import type { Metadata } from "next"
import TodosPage from "@/src/components/pages/Todos/page"

export const metadata: Metadata = {
  title: "Công việc",
  description: "Quản lý công việc cá nhân và tiến độ theo ngày",
  robots: { index: false, follow: false },
}

export default function Page() {
  return <TodosPage />
}
