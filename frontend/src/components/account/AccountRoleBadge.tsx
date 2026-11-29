import type { ApplicationRole } from "@/lib/auth/application-access"
import { Badge } from "@/src/components/ui/badge"
import { cn } from "@/lib/utils"

export function AccountRoleBadge({ role }: { role: ApplicationRole }) {
  return (
    <Badge
      data-slot="account-role"
      className={cn(
        "w-fit shrink-0",
        role === "admin"
          ? "border-secondary/30 bg-accent text-accent-foreground"
          : role === "caregiver"
            ? "border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950 dark:text-teal-300"
            : "border-purple-200 bg-purple-50 text-purple-800 dark:border-purple-800 dark:bg-purple-950 dark:text-purple-300"
      )}
    >
      {role === "admin" ? "Admin" : role === "caregiver" ? "Người chăm sóc" : "Người nhà"}
    </Badge>
  )
}
