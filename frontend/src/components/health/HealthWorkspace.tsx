"use client"

import { useState } from "react"
import { getHealthRecord } from "@/lib/services/health"
import { useResource } from "@/lib/hooks/use-resource"
import { Button } from "@/src/components/ui/button"
import { LoadError } from "@/src/components/care-group/GroupState"
import { HealthRecordForm } from "./HealthRecordForm"
import { HealthRecordView } from "./HealthRecordView"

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
  if (resource.loading) return <p>Đang tải hồ sơ sức khỏe...</p>
  if (resource.error)
    return <LoadError message={resource.error} retry={resource.refresh} />
  if (!resource.data) return null
  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Hồ sơ sức khỏe</h2>
        {canEdit && !editing && (
          <Button onClick={() => setEditing(true)}>Cập nhật hồ sơ</Button>
        )}
      </div>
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
