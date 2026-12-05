import { Add01Icon, Cancel01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { reportDate } from "@/lib/dashboard/dates"
import { elderAge } from "@/lib/dashboard/elders"
import type { CareGroupMember, ElderlyProfile } from "@/lib/types/care-group"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import { Button } from "@/src/components/ui/button"
import styles from "./assignments.module.css"

export function caregiverName(member: CareGroupMember) {
  return member.profile?.full_name?.trim() || "Người chăm sóc"
}

export function AssignmentRoster({
  caregivers,
  member,
  elders,
  disabled,
  onMember,
  onPick,
  onRemove,
}: {
  caregivers: CareGroupMember[]
  member: CareGroupMember
  elders: ElderlyProfile[]
  disabled: boolean
  onMember: (id: string) => void
  onPick: (replacing: string | null) => void
  onRemove: (id: string) => void
}) {
  const today = reportDate()

  return (
    <div className={styles.roster}>
      <nav aria-label="Người chăm sóc" className={styles.caregivers}>
        {caregivers.map((item) => (
          <button
            type="button"
            key={item.id}
            disabled={disabled}
            aria-pressed={item.id === member.id}
            className={styles.caregiver}
            onClick={() => onMember(item.id)}
          >
            <ProfileAvatar
              name={caregiverName(item)}
              src={item.profile?.avatar_url}
              className="size-10"
            />
            <span className="min-w-0 wrap-anywhere">
              {caregiverName(item)}
              {item.status === "suspended" && (
                <span className="block text-xs text-warning-ink">
                  Tạm ngưng
                </span>
              )}
            </span>
          </button>
        ))}
      </nav>
      <section className={styles.board} aria-label="Hồ sơ được phân công">
        <h3 className="text-sm font-semibold text-brand-ink">
          {caregiverName(member)}
        </h3>
        <div
          role="group"
          aria-label="Thẻ phân công"
          tabIndex={0}
          className={styles.slots}
        >
          {elders.map((elder) => {
            const age = elderAge(elder.date_of_birth, today)
            return (
              <article key={elder.id} className={styles.slot}>
                <button
                  type="button"
                  disabled={disabled}
                  aria-label={`Đổi hồ sơ ${elder.full_name}${age === null ? "" : `, ${age} tuổi`}`}
                  className={styles.portrait}
                  onClick={() => onPick(elder.id)}
                >
                  <ProfileAvatar
                    name={elder.full_name}
                    src={elder.avatar_url}
                    className={styles.portraitAvatar}
                  />
                  <span className={styles.portraitCaption}>
                    {age !== null && (
                      <span className={styles.portraitAge}>
                        <span>Tuổi</span> <span>{age}</span>
                      </span>
                    )}
                    <span
                      className={styles.portraitName}
                      title={elder.full_name}
                    >
                      {elder.full_name}
                    </span>
                  </span>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  className={styles.removeSlot}
                  aria-label={`Bỏ phân công ${elder.full_name}`}
                  disabled={disabled}
                  onClick={() => onRemove(elder.id)}
                >
                  <HugeiconsIcon icon={Cancel01Icon} aria-hidden="true" />
                </Button>
              </article>
            )
          })}
          <button
            type="button"
            disabled={disabled}
            aria-label="Thêm người cao tuổi"
            className={styles.addSlot}
            onClick={() => onPick(null)}
          >
            <HugeiconsIcon
              icon={Add01Icon}
              aria-hidden="true"
              className="size-11"
            />
          </button>
        </div>
      </section>
    </div>
  )
}
