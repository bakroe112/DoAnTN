"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import type { CommunityEntry, EntryKind } from "@/lib/types/community"
import { emptyCriteria, ENTRY_LABELS } from "@/lib/community/constants"
import { communityWrite } from "@/lib/services/community/entries"
import { useCommunity, useCommunityAction } from "@/lib/hooks/use-community"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { Textarea } from "@/src/components/ui/textarea"
import { NativeSelect } from "@/src/components/ui/native-select"
import { Button } from "@/src/components/ui/button"
import { PageHeader } from "@/src/components/ui/page-header"
import { CareCriteriaFields } from "./CareCriteriaFields"
import { CommunityGate, ActionError } from "./CommunityShared"
import { UserFacingError } from "@/lib/utils/error-message"
import { adminEditEntry } from "@/lib/services/community/admin"
import { removeUnusedEntryImage, uploadEntryImage } from "@/lib/services/community/images"
import { EntryImageField } from "./EntryImageField"

export function EntryForm({ initial, profile = false }: { initial?: CommunityEntry; profile?: boolean }) {
  const account = useCommunity()
  const router = useRouter()
  const action = useCommunityAction()
  const [kind, setKind] = useState<EntryKind>(initial?.kind ?? (profile ? "profile" : "knowledge"))
  const [title, setTitle] = useState(initial?.title ?? "")
  const [body, setBody] = useState(initial?.body ?? "")
  const [criteria, setCriteria] = useState(initial?.criteria?.region ? initial.criteria : emptyCriteria())
  const [submit, setSubmit] = useState(true)
  const [reason, setReason] = useState("")
  const [image, setImage] = useState<File | null | undefined>(undefined)
  const adminEditing = account.isAdmin && Boolean(initial?.id)
  async function save(e: React.FormEvent) {
    e.preventDefault()
    await action.run(async () => {
      if (!title.trim() || !body.trim()) throw new UserFacingError("Vui lòng nhập tiêu đề và nội dung.")
      if (kind !== "knowledge" && !criteria.skills.length)
        throw new UserFacingError("Chọn ít nhất một kỹ năng chăm sóc.")
      if (kind !== "knowledge" && !criteria.schedule_negotiable && !criteria.slots.length)
        throw new UserFacingError("Chọn ít nhất một ca chăm sóc hoặc tick Có thể trao đổi lịch.")
      if (adminEditing && !reason.trim()) throw new UserFacingError("Vui lòng nhập lý do chỉnh sửa.")
      if (!account.user) throw new UserFacingError("Vui lòng đăng nhập lại.")
      const uploaded = image ? await uploadEntryImage(account.user.id, image) : null
      const payload = { title, body, criteria, ...(image !== undefined && { image_path: uploaded }) }
      let result: { id: string }
      try {
        result = adminEditing
          ? await adminEditEntry(initial!.id, payload, reason)
          : await communityWrite("save_entry", { ...payload, id: initial?.id, kind, submit })
      } catch (error) {
        if (uploaded) void removeUnusedEntryImage(uploaded).catch(() => {})
        throw error
      }
      if (image !== undefined && initial?.image_path?.startsWith(`${account.user.id}/`))
        void removeUnusedEntryImage(initial.image_path).catch(() => {})
      router.push(`${account.isAdmin ? "/admin/content" : "/community"}/${result.id}`)
    })
  }
  const allowed: EntryKind[] = account.isAdmin
    ? [initial?.kind ?? "knowledge"]
    : account.role === "caregiver"
      ? ["knowledge", "introduction"]
      : ["knowledge", "request"]
  return (
    <CommunityGate account={account}>
      <div className="workspace max-w-4xl space-y-5">
        <PageHeader
          title={
            adminEditing
              ? "Chỉnh sửa nội dung"
              : profile
                ? "Hồ sơ nhận chăm sóc"
                : initial
                  ? "Chỉnh sửa bài đăng"
                  : "Viết bài mới"
          }
        />
        <form onSubmit={save} className="space-y-5 card-background rounded-card border bg-card p-4 sm:p-6">
          {!profile && (
            <FormField label="Loại bài">
              <NativeSelect
                value={kind}
                disabled={Boolean(initial)}
                onChange={(e) => setKind(e.target.value as EntryKind)}
              >
                {allowed.map((k) => (
                  <option key={k} value={k}>
                    {ENTRY_LABELS[k]}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
          )}
          <FormField label="Tiêu đề">
            <Input required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} />
          </FormField>
          <FormField label="Nội dung">
            <Textarea required rows={8} maxLength={20000} value={body} onChange={(e) => setBody(e.target.value)} />
          </FormField>
          <EntryImageField original={initial?.image_path} file={image} onChange={setImage} disabled={action.busy} />
          {kind === "request" && (
            <p className="text-sm text-muted-foreground">
              Chỉ viết những thông tin về người cần chăm sóc mà bạn muốn chia sẻ với thành viên trên bảng tin.
            </p>
          )}
          {kind !== "knowledge" && (
            <CareCriteriaFields value={criteria} onChange={setCriteria} request={kind === "request"} />
          )}
          {adminEditing ? (
            <FormField label="Lý do chỉnh sửa">
              <Textarea required rows={3} maxLength={2000} value={reason} onChange={(e) => setReason(e.target.value)} />
            </FormField>
          ) : (
            <FormField label="Lưu bài">
              <NativeSelect
                value={submit ? "submit" : "draft"}
                onChange={(e) => setSubmit(e.target.value === "submit")}
              >
                <option value="submit">Gửi admin duyệt</option>
                <option value="draft">Lưu bản nháp</option>
              </NativeSelect>
            </FormField>
          )}
          {initial?.status === "published" && (
            <p className="text-sm text-warning-ink">Lưu thay đổi sẽ tạm ẩn bản đang hiển thị để duyệt lại.</p>
          )}
          <ActionError error={action.error} />
          <div className="flex gap-2">
            <Button type="submit" disabled={action.busy}>
              {action.busy ? "Đang lưu..." : adminEditing ? "Lưu thay đổi" : submit ? "Gửi duyệt" : "Lưu nháp"}
            </Button>
            <Button type="button" variant="outline" onClick={() => router.back()}>
              Quay lại
            </Button>
          </div>
        </form>
      </div>
    </CommunityGate>
  )
}
