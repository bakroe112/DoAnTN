import type { ElderlyProfile } from "@/lib/types/care-group"
import { DetailsList } from "@/src/components/ui/details-list"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/src/components/ui/dialog"
import { Button } from "@/src/components/ui/button"
import { Skeleton } from "@/src/components/ui/skeleton"
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { LoadError } from "@/src/components/ui/resource-state"

const fields = [
  ["gender", "Giới tính"],
  ["phone", "Điện thoại"],
  ["address", "Địa chỉ"],
  ["emergency_contact", "Liên lạc khẩn cấp"],
  ["daily_habits", "Thói quen hàng ngày"],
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
          <FeedbackMessage className="text-muted-foreground">
            Không tìm thấy hồ sơ hoặc bạn không có quyền truy cập.
          </FeedbackMessage>
        ) : (
          <DetailsList
            layout="list"
            items={[
              {
                label: "Ngày sinh",
                value: profile.date_of_birth
                  ? new Date(
                      `${profile.date_of_birth}T00:00:00`
                    ).toLocaleDateString("vi-VN")
                  : null,
              },
              ...fields.map(([key, label]) => ({
                label,
                value:
                  key === "gender"
                    ? (genders[profile[key]] ?? profile[key])
                    : profile[key],
              })),
            ]}
          />
        )}
        <Button variant="outline" onClick={onClose}>
          Đóng
        </Button>
      </DialogContent>
    </Dialog>
  )
}
