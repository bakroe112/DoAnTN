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
}: {
  title: string
  icon: ComponentProps<typeof HugeiconsIcon>["icon"]
  children: ReactNode
  className?: string
}) {
  return (
    <section className={cn(styles.panel, className)}>
      <h3 className={styles.panelTitle}>
        <HugeiconsIcon icon={icon} aria-hidden="true" />
        <span>{title}</span>
      </h3>
      <div className={styles.panelBody}>{children}</div>
    </section>
  )
}
