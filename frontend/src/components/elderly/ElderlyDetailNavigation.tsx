import Link from "next/link"
import { useEffect, useRef, type KeyboardEvent } from "react"
import {
  Add01Icon,
  AnalyticsUpIcon,
  Calendar03Icon,
  MedicalFileIcon,
  Medicine02Icon,
  UserSquareIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { useElderlyByGroup } from "@/lib/hooks/use-elderly"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { Button } from "@/src/components/ui/button"
import { IconButton } from "@/src/components/ui/icon-button"
import { LoadingState } from "@/src/components/ui/resource-state"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import styles from "./elderly-detail.module.css"

const sections = [
  { id: "info", label: "Thông tin chung", icon: UserSquareIcon },
  { id: "health", label: "Hồ sơ sức khỏe", icon: MedicalFileIcon },
  { id: "medications", label: "Thuốc", icon: Medicine02Icon },
  { id: "schedule", label: "Lịch uống thuốc", icon: Calendar03Icon },
  { id: "summary", label: "Tổng hợp sức khỏe", icon: AnalyticsUpIcon },
] as const

export type ElderlySection = (typeof sections)[number]["id"]

export function ElderlySectionNavigation({
  section,
  onSelect,
}: {
  section: ElderlySection
  onSelect: (section: ElderlySection) => void
}) {
  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (event.altKey || event.ctrlKey || event.metaKey) return
    const current = sections.findIndex(({ id }) => id === section)
    let next: number
    switch (event.key) {
      case "ArrowDown":
      case "ArrowRight":
        next = (current + 1) % sections.length
        break
      case "ArrowUp":
      case "ArrowLeft":
        next = (current + sections.length - 1) % sections.length
        break
      case "Home":
        next = 0
        break
      case "End":
        next = sections.length - 1
        break
      default:
        return
    }
    event.preventDefault()
    onSelect(sections[next].id)
    event.currentTarget
      .querySelectorAll<HTMLElement>('[role="tab"]')
      [next]?.focus()
  }
  return (
    <div
      className={styles.sections}
      role="tablist"
      aria-label="Các mục hồ sơ người cao tuổi"
      aria-orientation="vertical"
      onKeyDown={navigate}
    >
      {sections.map(({ id, label, icon }) => (
        <Button
          key={id}
          id={`elderly-section-${id}`}
          className={styles.section}
          variant="ghost"
          type="button"
          role="tab"
          aria-selected={id === section}
          aria-controls="elderly-section-content"
          tabIndex={id === section ? 0 : -1}
          onClick={() => onSelect(id)}
        >
          <HugeiconsIcon icon={icon} aria-hidden="true" className="size-6" />
          <span>{label}</span>
        </Button>
      ))}
    </div>
  )
}

export function ElderlyProfileNavigation({
  id,
  profile,
  resource,
  onNavigate,
  onAdd,
  profileHref = (id) => `/elderly?id=${encodeURIComponent(id)}`,
  replace = false,
}: {
  id: string | null
  profile: ElderlyProfile | null
  resource: ReturnType<typeof useElderlyByGroup>
  onNavigate?: () => void
  onAdd?: () => void
  profileHref?: (id: string) => string
  replace?: boolean
}) {
  const roster = useRef<HTMLOListElement>(null)
  const { profiles } = resource
  const loading = !!id && resource.loading
  const error = id ? (resource.error ?? resource.refreshError) : null
  const items =
    profile && !profiles.some((item) => item.id === profile.id)
      ? [...profiles, profile]
      : profiles
  useEffect(() => {
    const list = roster.current
    const active = list?.querySelector('[aria-current="page"]')
    if (!list || !active) return
    const listBounds = list.getBoundingClientRect()
    const currentBounds = active.getBoundingClientRect()
    const left =
      Math.min(currentBounds.left - listBounds.left, 0) ||
      Math.max(currentBounds.right - listBounds.right, 0)
    const top =
      Math.min(currentBounds.top - listBounds.top, 0) ||
      Math.max(currentBounds.bottom - listBounds.bottom, 0)
    if (left || top) list.scrollBy({ left, top, behavior: "instant" })
  }, [id, items.length])
  if (!items.length && !loading && !error && !onAdd) return null

  return (
    <nav className={styles.profiles} aria-label="Hồ sơ cùng nhóm">
      <h2 className={styles.rosterTitle}>Hồ sơ cùng nhóm</h2>
      {loading && <LoadingState compact>Đang tải danh sách hồ sơ</LoadingState>}
      {error && (
        <div className="space-y-2">
          <p
            className="text-meta wrap-anywhere text-muted-foreground"
            role="status"
          >
            {error}
          </p>
          <Button variant="outline" onClick={resource.refresh}>
            Thử lại
          </Button>
        </div>
      )}
      <ol ref={roster} className={styles.roster}>
        {items.map((item, index) => {
          const person = profile?.id === item.id ? profile : item
          return (
            <li key={person.id} className={styles.rosterItem}>
              <Link
                href={profileHref(person.id)}
                replace={replace}
                scroll={false}
                prefetch={false}
                aria-current={person.id === id ? "page" : undefined}
                className={styles.profile}
                onNavigate={onNavigate}
              >
                <span aria-hidden="true" className={styles.profileNumber}>
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span aria-hidden="true" className={styles.orbit}>
                  <ProfileAvatar
                    name={person.full_name}
                    src={person.avatar_url}
                    className={styles.avatar}
                  />
                </span>
                <span className={styles.profileName}>{person.full_name}</span>
              </Link>
            </li>
          )
        })}
      </ol>
      {onAdd && (
        <div className={styles.rosterActions}>
          <IconButton
            icon={Add01Icon}
            label="Thêm người cao tuổi"
            size="icon-lg"
            variant="outline"
            className={styles.profileAction}
            aria-haspopup="dialog"
            onClick={onAdd}
          />
        </div>
      )}
    </nav>
  )
}
