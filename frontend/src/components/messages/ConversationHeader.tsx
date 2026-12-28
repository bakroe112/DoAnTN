import type { ReactNode } from "react"
import { cn } from "@/lib/utils"
import { PageHeader } from "@/src/components/ui/page-header"

export function ConversationHeader({
  title,
  metadata,
  leading,
  actions,
}: {
  title: string
  metadata?: string
  leading: ReactNode
  actions?: ReactNode
}) {
  return (
    <PageHeader
      as="h2"
      title={title}
      metadata={metadata}
      leading={leading}
      actions={actions}
      className={cn("card-background rounded-card border bg-card p-3 sm:p-4", Boolean(actions) && "flex-nowrap")}
    />
  )
}
