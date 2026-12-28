"use client"

import { useEffect, useState } from "react"
import { useCommunityAction } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import { displayTime } from "@/lib/community/constants"
import { loadCareIncidents, loadFeedbackQueue, resolveCareFeedback } from "@/lib/services/community/care-feedback"
import type { FeedbackReport, Severity } from "@/lib/types/care-feedback"
import { Button } from "@/src/components/ui/button"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { LoadingButton } from "@/src/components/ui/loading-button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/src/components/ui/dialog"
import { FormField } from "@/src/components/ui/form-field"
import { NativeSelect } from "@/src/components/ui/native-select"
import { Textarea } from "@/src/components/ui/textarea"
import { EmptyState, LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { AccountInfoDialog } from "./AccountInfoDialog"
import { EvidenceFiles } from "./CareReviewForm"
import { ActionError, Pagination } from "./CommunityShared"

const statuses = { pending: "Chờ xử lý", kept: "Đã giữ đánh giá", removed: "Đã gỡ đánh giá", dismissed: "Đã bác bỏ", confirmed: "Đã xác minh" }
type Decision = Exclude<FeedbackReport["status"], "pending">
const decisions = { kept: "Giữ đánh giá", removed: "Gỡ đánh giá", dismissed: "Bác bỏ báo cáo", confirmed: "Xác nhận vụ việc" }

export function AdminCareFeedback({ focus }: { focus?: string }) {
  const [history, setHistory] = useState(false)
  const [page, setPage] = useState(0)
  const [accountId, setAccountId] = useState<string | null>(null)
  const [change, setChange] = useState<{ report: FeedbackReport; decision: Decision } | null>(null)
  const [saved, setSaved] = useState("")
  const resource = useResource(JSON.stringify([page, focus ?? null, history]), loadFeedbackQueue, "Không thể tải báo cáo.")
  const reports = resource.data ?? []
  const refresh = resource.refresh
  useEffect(() => {
    window.addEventListener("care-discipline-changed", refresh)
    return () => window.removeEventListener("care-discipline-changed", refresh)
  }, [refresh])
  return (
    <section className="space-y-3">
      {!focus && <div className="flex flex-wrap gap-2">
        <Button size="sm" aria-pressed={!history} variant={!history ? "default" : "outline"} onClick={() => { setHistory(false); setPage(0) }}>Chờ xử lý</Button>
        <Button size="sm" aria-pressed={history} variant={history ? "default" : "outline"} onClick={() => { setHistory(true); setPage(0) }}>Đã xử lý</Button>
      </div>}
      <FeedbackMessage variant="success">{saved}</FeedbackMessage>
      {resource.refreshError && <LoadError message={resource.refreshError} retry={resource.refresh} />}
      {resource.loading ? <LoadingState /> : resource.error ? <LoadError message={resource.error} retry={resource.refresh} />
        : !reports.length ? <EmptyState description="Không có báo cáo phù hợp." /> : reports.map((report) => (
          <article key={report.id} aria-labelledby={"feedback-" + report.id} className="space-y-3 rounded-card border bg-card p-4">
            <header className="space-y-1">
              <h2 id={"feedback-" + report.id} className="font-semibold wrap-anywhere">{report.review_id ? "Đánh giá bị báo cáo" : "Tài khoản bị báo cáo"} · {report.target_name}</h2>
              <p className="text-sm text-muted-foreground">{statuses[report.status]} · {displayTime(report.created_at)}</p>
            </header>
            <p className="text-sm">Người báo cáo: {report.reporter_name}</p>
            <p className="text-sm whitespace-pre-wrap wrap-anywhere">{report.reason}</p>
            {report.review_id && <div className="space-y-2 rounded-lg bg-surface-secondary p-3 text-sm">
              <p className="font-semibold">{report.context.stars}/5 sao</p>
              {report.context.body && <p className="whitespace-pre-wrap wrap-anywhere">{report.context.body}</p>}
              {report.context.evidence?.length ? <EvidenceFiles paths={report.context.evidence} /> : null}
            </div>}
            <div className="flex flex-wrap gap-2">
              {report.status === "pending" && (report.review_id ? (["kept", "removed"] as const) : (["confirmed", "dismissed"] as const)).map((decision) => (
                <Button key={decision} type="button" size="lg"
                  variant={decision === "removed" ? "destructive-outline" : decision === "confirmed" ? "default" : "outline"}
                  onClick={() => { setSaved(""); setChange({ report, decision }) }}>
                  {decisions[decision]}
                </Button>
              ))}
              <Button type="button" size="lg" variant="ghost" onClick={() => setAccountId(report.target_id)}>
                Xem lịch sử tài khoản
              </Button>
            </div>
          </article>
        ))}
      {!focus && (page > 0 || reports.length === 20) &&
        <Pagination page={page} hasNext={reports.length === 20} onChange={setPage} />}
      <AccountInfoDialog accountId={accountId} onClose={() => setAccountId(null)} />
      {change && <ResolveFeedback report={change.report} decision={change.decision} onClose={() => setChange(null)}
        onSaved={() => {
          setSaved(`${statuses[change.decision]} · ${change.report.target_name}.`)
          setChange(null)
          resource.refresh()
        }} />}
    </section>
  )
}

function ResolveFeedback({ report, decision, onClose, onSaved }: {
  report: FeedbackReport; decision: Decision; onClose: () => void; onSaved: () => void
}) {
  const action = useCommunityAction()
  const [severity, setSeverity] = useState<Severity | "">("")
  const [note, setNote] = useState("")
  const [incident, setIncident] = useState("")
  const incidents = useResource(decision === "confirmed" ? JSON.stringify([report.target_id, 0]) : null,
    loadCareIncidents, "Không thể tải vụ việc đã xác minh.")
  const [selected, setSelected] = useState<string[]>([])
  const isAccount = !report.review_id
  const related = useResource(isAccount ? JSON.stringify([0, report.id, false]) : null,
    loadFeedbackQueue, "Không thể tải báo cáo liên quan.")
  const candidates = related.data?.filter((item) => item.id !== report.id) ?? []
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !action.busy) onClose() }}>
      <DialogContent className="max-h-[88dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{decisions[decision]}</DialogTitle>
          <DialogDescription>
            Báo cáo của {report.reporter_name} về {report.target_name}. Quyết định được lưu trong lịch sử quản trị.
          </DialogDescription>
        </DialogHeader>
        <form className="space-y-3" onSubmit={(event) => {
          event.preventDefault()
          void action.run(async () => {
            await resolveCareFeedback([report.id, ...selected], decision, incident ? null : severity || null,
              incident ? null : note || null, incident || null, report.marks)
            onSaved()
            if (severity && !incident) window.dispatchEvent(new Event("care-discipline-changed"))
          })
        }}>
          {related.error && <LoadError message={related.error} retry={related.refresh} />}
          {candidates.length > 0 && <fieldset disabled={action.busy} className="space-y-2 text-sm">
            <legend className="font-medium">Báo cáo liên quan về cùng tài khoản</legend>
            {candidates.map((item) => <label key={item.id} className="flex items-start gap-2">
              <input className="mt-1" type="checkbox" checked={selected.includes(item.id)}
                onChange={(event) => setSelected(event.target.checked
                  ? [...selected, item.id] : selected.filter((id) => id !== item.id))} />
              <span className="wrap-anywhere">{item.reporter_name} · {item.reason}</span>
            </label>)}
          </fieldset>}
          {decision === "confirmed" && incidents.data?.length ? <FormField label="Vụ việc">
            <NativeSelect value={incident} onChange={(event) => setIncident(event.target.value)}>
              <option value="">Ghi nhận vụ việc mới</option>
              {incidents.data.map((item) => <option key={item.id} value={item.id}>
                {displayTime(item.created_at)} · {item.note.slice(0, 70)}
              </option>)}
            </NativeSelect>
          </FormField> : null}
          {incidents.error && <LoadError message={incidents.error} retry={incidents.refresh} />}
          {decision === "confirmed" && !incident && <>
            <FormField label="Kết quả kỷ luật">
              <NativeSelect value={severity} onChange={(event) => setSeverity(event.target.value as Severity | "")}>
                <option value="">Xác minh, không đánh dấu</option>
                {report.marks < 4 && <>
                  <option value="notice">Đánh dấu · Nhắc nhở</option>
                  <option value="warning">Đánh dấu · Cảnh cáo</option>
                  <option value="serious">Đánh dấu · Nghiêm trọng</option>
                </>}
              </NativeSelect>
            </FormField>
            {severity && report.marks === 3 && <p className="rounded-lg bg-danger-soft p-3 text-sm text-danger-ink">Dấu thứ tư sẽ khóa vĩnh viễn tài khoản.</p>}
            <FormField label="Lý do xử lý">
              <Textarea value={note} maxLength={2000} required onChange={(event) => setNote(event.target.value)} />
              <span className="block text-xs text-muted-foreground">Tài khoản sẽ thấy lý do này nếu vụ việc được đánh dấu.</span>
            </FormField>
          </>}
          <ActionError error={action.error} />
          <div className="flex flex-wrap justify-end gap-2">
            <Button type="button" variant="outline" disabled={action.busy} onClick={onClose}>Hủy</Button>
            <LoadingButton
              type="submit"
              variant={decision === "removed" ? "destructive" : "default"}
              pendingLabel={action.busy ? "Đang lưu quyết định" : undefined}
              disabled={decision === "confirmed" && (incidents.loading || (!incident && !note.trim()))}
            >
              {decisions[decision]}
            </LoadingButton>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
