import type { ElderlyProfile } from "@/lib/types/care-group"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/src/components/ui/dialog"
import { Button } from "@/src/components/ui/button"
import { LoadError } from "@/src/components/care-group/GroupState"
import { Skeleton } from "@/src/components/ui/skeleton"

const fields = [
  ["gender", "Giới tính"],
  ["phone", "Điện thoại"],
  ["address", "Địa chỉ"],
  ["health_conditions", "Tình trạng sức khỏe"],
  ["emergency_contact", "Liên lạc khẩn cấp"],
  ["notes", "Ghi chú"],
] as const
const genders: Record<string, string> = {
  male: "Nam",
  female: "Nữ",
  other: "Khác",
}

export function ElderlyDetailDialog({
  open,
  profile,
  loading,
  error,
  retry,
  onClose,
}: {
  open: boolean
  profile: ElderlyProfile | null
  loading: boolean
  error: string | null
  retry: () => void
  onClose: () => void
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) onClose()
      }}
    >
      <DialogContent className="max-h-[90vh] w-[calc(100%-2rem)] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {profile?.full_name ?? "Chi tiết người cao tuổi"}
          </DialogTitle>
          <DialogDescription>Hồ sơ trong nhóm chăm sóc</DialogDescription>
        </DialogHeader>
        {loading ? (
          <Skeleton className="h-48" />
        ) : error ? (
          <LoadError message={error} retry={retry} />
        ) : !profile ? (
          <p role="alert" className="text-sm text-muted-foreground">
            Không tìm thấy hồ sơ hoặc bạn không có quyền truy cập.
          </p>
        ) : (
          <dl className="space-y-3 text-sm">
            <div>
              <dt className="text-muted-foreground">Ngày sinh</dt>
              <dd>
                {profile.date_of_birth
                  ? new Date(
                      `${profile.date_of_birth}T00:00:00`
                    ).toLocaleDateString("vi-VN")
                  : "Chưa cập nhật"}
              </dd>
            </div>
            {fields.map(([key, label]) => (
              <div key={key}>
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="break-words whitespace-pre-wrap">
                  {(key === "gender"
                    ? (genders[profile[key]] ?? profile[key])
                    : profile[key]) || "Chưa cập nhật"}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <Button variant="outline" onClick={onClose}>
          Đóng
        </Button>
      </DialogContent>
    </Dialog>
  )
}
