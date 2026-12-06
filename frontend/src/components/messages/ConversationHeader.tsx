import type { ReactNode } from "react"
import { PageHeader } from "@/src/components/ui/page-header"

export function ConversationHeader({
  title,
  description,
  leading,
}: {
  title: string
  description: string
  leading: ReactNode
}) {
  return (
    <PageHeader
      as="h2"
      title={title}
      description={description}
      leading={leading}
      className="card-heading rounded-card border p-3 sm:p-4"
    />
  )
}
