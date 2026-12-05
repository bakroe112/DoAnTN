import {
  ArrowRight01Icon,
  Delete02Icon,
  PencilEdit02Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { IconButton } from "@/src/components/ui/icon-button"
import Link from "next/link"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { EmptyState } from "@/src/components/ui/resource-state"
import { Card } from "@/src/components/ui/card"
import { ProfileAvatar } from "@/src/components/account/ProfileAvatar"
import { DetailsList } from "@/src/components/ui/details-list"

export function ElderlyCards({
  profiles,
  onEdit,
  onDelete,
  onNavigate,
  deleting,
}: {
  profiles: ElderlyProfile[]
  onEdit?: (profile: ElderlyProfile) => void
  onDelete?: (id: string) => void
  onNavigate?: () => void
  deleting?: string | null
}) {
  if (profiles.length === 0)
    return (
      <Card className="p-8 text-center text-sm text-muted-foreground">
        <EmptyState description="Chưa có người cao tuổi nào trong nhóm này / hoặc chưa được phân công." />
      </Card>
    )
  return (
    <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-3">
      {profiles.map((profile) => (
        <Card
          key={profile.id}
          role="article"
          aria-label={profile.full_name}
          className="flex flex-col gap-4 p-4 sm:p-5"
        >
          <Link
            href={`/elderly?id=${profile.id}`}
            onNavigate={onNavigate}
            className="flex items-center gap-3 rounded-md outline-offset-4 hover:text-brand-ink"
          >
            <ProfileAvatar
              name={profile.full_name}
              src={profile.avatar_url}
              className="size-11"
            />
            <h2 className="min-w-0 flex-1 text-lg font-semibold wrap-anywhere">
              {profile.full_name}
            </h2>
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              aria-hidden="true"
              className="size-4 shrink-0 text-brand-ink"
            />
          </Link>
          <DetailsList
            className="flex flex-wrap gap-x-6 gap-y-2"
            items={[
              {
                label: "Ngày sinh",
                value: profile.date_of_birth?.split("-").reverse().join("/"),
                numeric: true,
              },
              { label: "Điện thoại", value: profile.phone, numeric: true },
            ]}
          />
          {onEdit && onDelete && (
            <div className="mt-auto flex gap-2 border-t pt-3">
              <IconButton
                variant="primary-outline"
                size="icon-sm"
                disabled={Boolean(deleting)}
                onClick={() => onEdit(profile)}
                icon={PencilEdit02Icon}
                label={`Sửa hồ sơ ${profile.full_name}`}
              />
              <IconButton
                variant="destructive-outline"
                size="icon-sm"
                disabled={Boolean(deleting)}
                onClick={() => onDelete(profile.id)}
                busyLabel={
                  deleting === profile.id ? "Đang xóa hồ sơ..." : undefined
                }
                icon={Delete02Icon}
                label={`Xóa hồ sơ ${profile.full_name}`}
              />
            </div>
          )}
        </Card>
      ))}
    </div>
  )
}
