"use client"

import { useState } from "react"
import { getHealthRecord } from "@/lib/services/health"
import { useResource } from "@/lib/hooks/use-resource"
import { Button } from "@/src/components/ui/button"
import { HealthRecordForm } from "./HealthRecordForm"
import { HealthRecordView } from "./HealthRecordView"
import { PageHeader } from "@/src/components/ui/page-header"
import { LoadingState, LoadError } from "@/src/components/ui/resource-state"

export function HealthWorkspace({
  elderlyId,
  canEdit,
}: {
  elderlyId: string
  canEdit: boolean
}) {
  const resource = useResource(
    elderlyId,
    getHealthRecord,
    "Không thể tải hồ sơ sức khỏe"
  )
  const [editing, setEditing] = useState(false)
  if (resource.loading)
    return <LoadingState>Đang tải hồ sơ sức khỏe...</LoadingState>
  if (resource.error)
    return <LoadError message={resource.error} retry={resource.refresh} />
  if (!resource.data) return null
  return (
    <section className="space-y-5">
      <PageHeader
        as="h2"
        title="Hồ sơ sức khỏe"
        actions={
          canEdit &&
          !editing && (
            <Button onClick={() => setEditing(true)}>Cập nhật hồ sơ</Button>
          )
        }
      />
      {editing ? (
        <HealthRecordForm
          record={resource.data}
          canEdit={canEdit}
          onCancel={() => setEditing(false)}
          onSaved={() => {
            setEditing(false)
            resource.refresh()
          }}
        />
      ) : (
        <HealthRecordView record={resource.data} />
      )}
    </section>
  )
}
