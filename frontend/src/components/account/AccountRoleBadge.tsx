import type { AccountRole } from "@/lib/types/caregiver"
import { Badge } from "@/src/components/ui/badge"
import { cn } from "@/lib/utils"

export function AccountRoleBadge({ role }: { role: AccountRole }) {
  return (
    <Badge
      className={cn(
        "w-fit shrink-0",
        role === "caregiver"
          ? "border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-300"
          : "border-purple-200 bg-purple-50 text-purple-800 dark:border-purple-800 dark:bg-purple-950 dark:text-purple-300"
      )}
    >
      {role}
    </Badge>
  )
}
