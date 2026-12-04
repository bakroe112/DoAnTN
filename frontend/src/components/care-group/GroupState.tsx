import type { CareGroup } from "@/lib/types/care-group"
import { useId } from "react"
import { EmptyState } from "@/src/components/ui/resource-state"
import { Card } from "@/src/components/ui/card"
import { NativeSelect } from "@/src/components/ui/native-select"
import { ButtonLink } from "@/src/components/ui/button-link"
import { cn } from "@/lib/utils"

export function NoGroups() {
  return (
    <Card className="p-8 text-center">
      <EmptyState
        description="Bạn chưa có nhóm chăm sóc đang hoạt động."
        action={
          <ButtonLink href="/" variant="outline" className="mt-2">
            Về Dashboard
          </ButtonLink>
        }
      />
    </Card>
  )
}

export function GroupSelector({
  groups,
  value,
  onChange,
  showSingle = false,
  className,
}: {
  groups: CareGroup[]
  value: string | null
  onChange: (id: string) => void
  showSingle?: boolean
  className?: string
}) {
  const id = useId()
  if (groups.length < (showSingle ? 1 : 2)) return null
  return (
    <div className={cn("flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 text-sm", className)}>
      <label htmlFor={id} className="font-medium text-foreground">
        Nhóm chăm sóc
      </label>
      <NativeSelect
        id={id}
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        className="w-auto max-w-full"
      >
        {groups.map((group) => (
          <option key={group.id} value={group.id}>
            {group.name}
          </option>
        ))}
      </NativeSelect>
    </div>
  )
}
