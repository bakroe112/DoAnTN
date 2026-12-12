import type { ComponentProps, ReactNode } from "react"
import { HugeiconsIcon } from "@hugeicons/react"
import { cn } from "@/lib/utils"
import { PageHeader } from "@/src/components/ui/page-header"
import styles from "./profile-panel.module.css"

export function ProfileSectionHeader({
  title,
  actions,
}: {
  title: string
  actions?: ReactNode
}) {
  return (
    <PageHeader
      as="h2"
      title={title}
      actions={actions}
      className={styles.sectionHeader}
      titleClassName={styles.sectionTitle}
    />
  )
}

export function ProfilePanel({
  title,
  icon,
  children,
  className,
  bodyClassName,
  heading: Heading = "h3",
  "aria-label": label,
}: {
  title: ReactNode
  icon?: ComponentProps<typeof HugeiconsIcon>["icon"]
  children: ReactNode
  className?: string
  bodyClassName?: string
  heading?: "h2" | "h3" | "h4"
  "aria-label"?: string
}) {
  return (
    <section aria-label={label} className={cn(styles.panel, className)}>
      <Heading className={styles.panelTitle}>
        {icon && <HugeiconsIcon icon={icon} aria-hidden="true" />}
        <span>{title}</span>
      </Heading>
      <div className={cn(styles.panelBody, bodyClassName)}>{children}</div>
    </section>
  )
}
