"use client"

import { useState } from "react"
import { Flag02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useCommunityAction } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import { displayTime } from "@/lib/community/constants"
import { loadCareIncidents, markCareIncident } from "@/lib/services/community/care-feedback"
import type { CareIncident, Severity } from "@/lib/types/care-feedback"
import { Disclosure } from "@/src/components/shared/disclosure"
import { IconButton } from "@/src/components/ui/icon-button"
import { LoadingButton } from "@/src/components/ui/loading-button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/src/components/ui/dialog"
import { FormField } from "@/src/components/ui/form-field"
import { NativeSelect } from "@/src/components/ui/native-select"
import { LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { ActionError, Pagination } from "./CommunityShared"

export function AdminCareIncidents({ userId, marks, onChanged }: { userId: string; marks: number; onChanged: () => void }) {
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<CareIncident | null>(null)
  const resource = useResource(JSON.stringify([userId, page]), loadCareIncidents, "Không thể tải vụ việc đã xác minh.")
  if (resource.loading) return <LoadingState />
  if (resource.error) return <LoadError message={resource.error} retry={resource.refresh} />
  const incidents = resource.data ?? []
  if (!incidents.length && page === 0) return null
  return (
    <Disclosure label="Vụ việc đã xác minh">
      <ul className="space-y-2">
        {incidents.map((item) => <li key={item.id} className="space-y-2 rounded-lg bg-surface-secondary p-3 text-sm">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0 space-y-1">
              <p className="whitespace-pre-wrap wrap-anywhere font-medium">{item.note}</p>
              <p className="text-muted-foreground">{displayTime(item.created_at)} · {item.reports} báo cáo{item.level && " · Lv. " + item.level}</p>
            </div>
            {!item.level && marks < 4 && (
              <IconButton icon={Flag02Icon} label="Đánh dấu vụ việc" size="icon-lg"
                variant="ghost" className="rounded-full text-muted-foreground" onClick={() => setSelected(item)} />
            )}
          </div>
        </li>)}
      </ul>
      <Pagination page={page} hasNext={incidents.length === 20} onChange={setPage} />
      {selected && <MarkCase item={selected} marks={marks} onClose={() => setSelected(null)} onSaved={() => {
        setSelected(null)
        resource.refresh()
        onChanged()
      }} />}
    </Disclosure>
  )
}

function MarkCase({ item, marks, onClose, onSaved }: {
  item: CareIncident; marks: number; onClose: () => void; onSaved: () => void
}) {
  const [severity, setSeverity] = useState<Severity>("notice")
  const action = useCommunityAction()
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !action.busy) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Đánh dấu vụ việc đã xác minh</DialogTitle>
          <DialogDescription>{item.note}</DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={(event) => {
          event.preventDefault()
          void action.run(async () => {
            await markCareIncident(item.id, severity, marks)
            onSaved()
            window.dispatchEvent(new Event("care-discipline-changed"))
          })
        }}>
          <FormField label="Mức độ">
            <NativeSelect value={severity} onChange={(event) => setSeverity(event.target.value as Severity)}>
              <option value="notice">Nhắc nhở</option>
              <option value="warning">Cảnh cáo</option>
              <option value="serious">Nghiêm trọng</option>
            </NativeSelect>
          </FormField>
          {marks === 3 && <p className="rounded-lg bg-danger-soft p-3 text-sm text-danger-ink">Dấu thứ tư sẽ khóa vĩnh viễn tài khoản.</p>}
          <ActionError error={action.error} />
          <LoadingButton type="submit" variant={marks === 3 ? "destructive" : "default"}
            pendingLabel={action.busy ? "Đang đánh dấu vụ việc" : undefined}>
            <HugeiconsIcon icon={Flag02Icon} aria-hidden />
            Xác nhận đánh dấu
          </LoadingButton>
        </form>
      </DialogContent>
    </Dialog>
  )
}
