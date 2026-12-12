import type { ReactNode } from "react"
import { TaskDaily01Icon } from "@hugeicons/core-free-icons"
import { IconTile } from "@/src/components/shared/icon-tile"
import { PageHeader } from "@/src/components/ui/page-header"

export function WorkPageHeader({ actions }: { actions: ReactNode }) {
  return (
    <PageHeader
      className="rounded-card border bg-card card-background px-4 py-5 sm:px-6"
      leading={
        <IconTile
          icon={TaskDaily01Icon}
          className="size-11 sm:size-14 [&>svg]:size-6"
        />
      }
      title="Công việc"
      actions={actions}
    />
  )
}
