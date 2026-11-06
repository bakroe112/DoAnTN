import Link from "next/link"
import type { CareGroup } from "@/lib/types/care-group"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"
import { Skeleton } from "@/src/components/ui/skeleton"

export function LoadError({
  message,
  retry,
}: {
  message: string
  retry: () => void
}) {
  return (
    <div
      role="alert"
      className="rounded-xl bg-destructive/10 p-4 text-sm text-destructive"
    >
      <p>{message}</p>
      <Button variant="outline" size="sm" className="mt-2" onClick={retry}>
        Thử lại
      </Button>
    </div>
  )
}

export function GroupLoading() {
  return (
    <div aria-label="Đang tải" className="space-y-4 p-6">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-40" />
    </div>
  )
}

export function NoGroups() {
  return (
    <Card className="p-8 text-center">
      <p className="text-sm text-muted-foreground">
        Bạn chưa có nhóm chăm sóc đang hoạt động.
      </p>
      <Link href="/">
        <Button variant="outline" className="mt-4">
          Về Dashboard
        </Button>
      </Link>
    </Card>
  )
}

export function GroupSelector({
  groups,
  value,
  onChange,
}: {
  groups: CareGroup[]
  value: string | null
  onChange: (id: string) => void
}) {
  if (groups.length < 2) return null
  return (
    <div className="flex items-center gap-2 text-sm">
      <label htmlFor="care-group-select" className="text-muted-foreground">
        Nhóm chăm sóc:
      </label>
      <select
        id="care-group-select"
        value={value ?? ""}
        onChange={(event) => onChange(event.target.value)}
        className="max-w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
      >
        {groups.map((group) => (
          <option key={group.id} value={group.id}>
            {group.name}
          </option>
        ))}
      </select>
    </div>
  )
}
