import { UserGroupIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { CareGroup } from "@/lib/types/care-group"
import { Button } from "@/src/components/ui/button"
import styles from "./conversation-layout.module.css"

export function CareGroupConversationList({
  groups,
  selectedId,
  onSelect,
  title = "Nhóm chăm sóc",
}: {
  groups: CareGroup[]
  selectedId?: string
  onSelect: (id: string) => void
  title?: string
}) {
  return (
    <section aria-label={title} className="min-w-0">
      <h2 className="text-meta px-1 pb-2 font-semibold text-muted-foreground">
        {title}
      </h2>
      {groups.length === 0 && (
        <p className="px-1 text-sm text-muted-foreground">
          Chưa có nhóm chăm sóc.
        </p>
      )}
      <ul className={styles.groups}>
        {groups.map((group) => (
          <li key={group.id}>
            <Button
              type="button"
              variant="outline"
              className={styles.group}
              aria-pressed={group.id === selectedId}
              onClick={() => onSelect(group.id)}
            >
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-surface-secondary">
                <HugeiconsIcon icon={UserGroupIcon} aria-hidden />
              </span>
              <span className="min-w-0 wrap-anywhere">{group.name}</span>
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
