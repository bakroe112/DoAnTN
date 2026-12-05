import { ArrowLeft01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useState } from "react"
import { useResource } from "@/lib/hooks/use-resource"
import { getHealthRecord } from "@/lib/services/health"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import { personalDetails } from "@/src/components/elderly/elderly-profile-details"
import { HealthRecordView } from "@/src/components/health/HealthRecordView"
import { allergyLabels } from "@/src/components/health/AllergyEditor"
import { Badge } from "@/src/components/ui/badge"
import { Button } from "@/src/components/ui/button"
import { DetailsList } from "@/src/components/ui/details-list"
import {
  EmptyState,
  LoadError,
  LoadingState,
} from "@/src/components/ui/resource-state"
import styles from "./assignments.module.css"

export function ElderlyAssignmentPicker({
  elders,
  replacing,
  selected,
  onBack,
  onSelect,
}: {
  elders: ElderlyProfile[]
  replacing: string | null
  selected: ReadonlySet<string>
  onBack: () => void
  onSelect: (id: string) => void
}) {
  const [focusedId, setFocusedId] = useState(
    replacing ??
      (elders.find((elder) => !selected.has(elder.id)) ?? elders[0])?.id
  )
  const [expanded, setExpanded] = useState(false)
  const elder = elders.find((item) => item.id === focusedId)
  const canSelect = elder && !selected.has(elder.id)
  const health = useResource(
    elder?.id ?? null,
    getHealthRecord,
    "Không thể tải hồ sơ sức khỏe."
  )

  return (
    <>
      <Button
        variant="ghost"
        type="button"
        className="justify-self-start"
        onClick={onBack}
      >
        <HugeiconsIcon icon={ArrowLeft01Icon} aria-hidden="true" />
        Quay lại phân công
      </Button>
      {elder ? (
        <div className={styles.picker}>
          <ul
            aria-label="Danh sách người cao tuổi"
            className={styles.elderList}
          >
            {elders.map((item) => (
              <li key={item.id} className="min-w-0">
                <button
                  type="button"
                  aria-pressed={item.id === focusedId}
                  className={styles.elderChoice}
                  onClick={() => {
                    setFocusedId(item.id)
                    setExpanded(false)
                  }}
                >
                  <ProfileAvatar
                    name={item.full_name}
                    src={item.avatar_url}
                    className="size-12"
                  />
                  <span className="block w-full wrap-anywhere">
                    {item.full_name}
                  </span>
                  {selected.has(item.id) && (
                    <Badge variant="secondary">Trong danh sách</Badge>
                  )}
                </button>
              </li>
            ))}
          </ul>
          <section
            aria-label="Thông tin người cao tuổi"
            className={styles.preview}
          >
            <div className="flex items-center gap-3">
              <ProfileAvatar
                name={elder.full_name}
                src={elder.avatar_url}
                className="size-14"
              />
              <h3 className="min-w-0 text-xl font-semibold wrap-anywhere">
                {elder.full_name}
              </h3>
            </div>
            <DetailsList
              items={personalDetails(elder)}
              className="sm:grid-cols-2"
            />
            <section className="space-y-3 border-t pt-4" id="assignment-health">
              <h4 className="font-semibold">Hồ sơ sức khỏe</h4>
              {health.loading && <LoadingState />}
              {health.error && (
                <LoadError message={health.error} retry={health.refresh} />
              )}
              {health.data &&
                (expanded ? (
                  <HealthRecordView record={health.data} />
                ) : (
                  <DetailsList
                    layout="list"
                    items={[
                      {
                        label: "Dị ứng",
                        value:
                          health.data.profile.allergies
                            .map((allergy) => allergy.name)
                            .join(", ") ||
                          allergyLabels[health.data.profile.allergy_status],
                      },
                      {
                        label: "Bệnh lý đang theo dõi",
                        value:
                          health.data.conditions
                            .filter(
                              (condition) => condition.status !== "resolved"
                            )
                            .map((condition) => condition.name)
                            .join(", ") || "Chưa có ghi nhận",
                      },
                    ]}
                  />
                ))}
            </section>
          </section>
        </div>
      ) : (
        <EmptyState description="Nhóm chưa có hồ sơ người cao tuổi để phân công." />
      )}
      <footer className={styles.actions}>
        <Button
          variant="outline"
          size="lg"
          disabled={!health.data}
          aria-expanded={expanded}
          aria-controls={elder ? "assignment-health" : undefined}
          onClick={() => setExpanded((value) => !value)}
        >
          {expanded ? "Thu gọn" : "Chi tiết"}
        </Button>
        <Button
          size="lg"
          disabled={!canSelect}
          onClick={() => elder && onSelect(elder.id)}
        >
          Chọn
        </Button>
      </footer>
    </>
  )
}
