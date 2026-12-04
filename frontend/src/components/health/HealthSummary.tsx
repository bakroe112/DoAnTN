"use client"

import { PrinterIcon, RefreshIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { createPortal } from "react-dom"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { getHealthRecord } from "@/lib/services/health"
import { getMedicationsByElderlyId } from "@/lib/services/medication"
import { useResource } from "@/lib/hooks/use-resource"
import { ProfileSectionHeader } from "@/src/components/elderly/ProfilePanel"
import panelStyles from "@/src/components/elderly/profile-panel.module.css"
import { Button } from "@/src/components/ui/button"
import { IconButton } from "@/src/components/ui/icon-button"
import { LoadingState, LoadError } from "@/src/components/ui/resource-state"
import { HealthReport } from "./HealthReport"

async function loadSummary(id: string) {
  const [health, medications] = await Promise.all([
    getHealthRecord(id),
    getMedicationsByElderlyId(id),
  ])
  return { health, medications, preparedAt: new Date() }
}

export function HealthSummary({ profile }: { profile: ElderlyProfile }) {
  const resource = useResource(
    profile.id,
    loadSummary,
    "Không thể tải bản tổng hợp sức khỏe"
  )
  if (resource.loading)
    return <LoadingState>Đang tải bản tổng hợp...</LoadingState>
  if (resource.error)
    return <LoadError message={resource.error} retry={resource.refresh} />
  if (!resource.data) return null

  return (
    <section className={`${panelStyles.workspace} space-y-5`}>
      <ProfileSectionHeader
        title="Tổng hợp sức khỏe"
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              onClick={() => window.print()}
              disabled={resource.refreshing}
            >
              <HugeiconsIcon icon={PrinterIcon} aria-hidden="true" />
              In A4 / Lưu PDF
            </Button>
            <IconButton
              variant="outline"
              onClick={resource.refresh}
              busyLabel={
                resource.refreshing
                  ? "Đang cập nhật bản tổng hợp..."
                  : undefined
              }
              disabled={resource.refreshing}
              icon={RefreshIcon}
              label="Cập nhật bản tổng hợp sức khỏe"
            />
          </div>
        }
      />
      {resource.refreshError && (
        <LoadError message={resource.refreshError} retry={resource.refresh} />
      )}
      <HealthReport profile={profile} {...resource.data} />
      {createPortal(
        <div className="health-print-root">
          <HealthReport profile={profile} {...resource.data} print />
        </div>,
        document.body
      )}
    </section>
  )
}
