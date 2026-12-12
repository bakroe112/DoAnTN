import { Tick02Icon, UserGroupIcon } from "@hugeicons/core-free-icons"
import { DASHBOARD_PATH } from "@/lib/auth/application-access"
import { HugeiconsIcon } from "@hugeicons/react"
import type { CareGroup } from "@/lib/types/care-group"
import { useId } from "react"
import { Button } from "@/src/components/ui/button"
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
          <ButtonLink href={DASHBOARD_PATH} variant="outline" className="mt-2">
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
  variant = "select",
  className,
}: {
  groups: CareGroup[]
  value: string | null
  onChange: (id: string) => void
  showSingle?: boolean
  variant?: "select" | "cards"
  className?: string
}) {
  const id = useId()
  if (groups.length < (showSingle ? 1 : 2)) return null
  if (variant === "cards")
    return (
      <div role="group" aria-labelledby={id} className={cn("space-y-2", className)}>
        <p id={id} className="font-medium text-foreground">
          Nhóm chăm sóc
        </p>
        <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,14rem),1fr))] gap-2">
          {groups.map((group) => (
            <Button
              key={group.id}
              type="button"
              variant="outline"
              aria-pressed={group.id === value}
              className="h-auto min-h-12 min-w-0 justify-start gap-2 bg-card px-3 py-2 text-left whitespace-normal text-foreground aria-pressed:bg-brand-soft aria-pressed:text-brand-ink"
              onClick={() => {
                if (group.id !== value) onChange(group.id)
              }}
            >
              <HugeiconsIcon icon={UserGroupIcon} aria-hidden="true" />
              <span className="min-w-0 flex-1 wrap-anywhere">{group.name}</span>
              {group.id === value && (
                <HugeiconsIcon icon={Tick02Icon} aria-hidden="true" />
              )}
            </Button>
          ))}
        </div>
      </div>
    )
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
