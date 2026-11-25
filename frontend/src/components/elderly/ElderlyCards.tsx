import { Delete02Icon, PencilEdit02Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import Link from "next/link"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { EmptyState } from "@/src/components/ui/resource-state"
import { Card } from "@/src/components/ui/card"

export function ElderlyCards({
  profiles,
  onEdit,
  onDelete,
  deleting,
}: {
  profiles: ElderlyProfile[]
  onEdit?: (profile: ElderlyProfile) => void
  onDelete?: (id: string) => void
  deleting?: string | null
}) {
  if (profiles.length === 0)
    return (
      <Card className="p-8 text-center text-sm text-muted-foreground">
        <EmptyState description="Chưa có người cao tuổi nào trong nhóm này." />
      </Card>
    )
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {profiles.map((profile) => (
        <Card
          key={profile.id}
          role="article"
          aria-label={profile.full_name}
          className="gap-3 p-4"
        >
          <Link
            href={`/elderly?id=${profile.id}`}
            className="rounded-md outline-offset-4 hover:text-primary"
          >
            <h2 className="font-semibold">{profile.full_name}</h2>
            {profile.date_of_birth && (
              <p className="mt-1 text-sm text-muted-foreground">
                Ngày sinh:{" "}
                {new Date(
                  `${profile.date_of_birth}T00:00:00`
                ).toLocaleDateString("vi-VN")}
              </p>
            )}
            {profile.phone && (
              <p className="text-sm text-muted-foreground">{profile.phone}</p>
            )}
            <p className="mt-3 text-sm text-primary">Xem chi tiết</p>
          </Link>
          {onEdit && onDelete && (
            <div className="flex gap-2 border-t pt-3">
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
                busyLabel={deleting === profile.id ? "Đang xóa hồ sơ..." : undefined}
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
