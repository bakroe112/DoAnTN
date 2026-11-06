import Link from "next/link"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { Button } from "@/src/components/ui/button"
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
        Chưa có người cao tuổi nào trong nhóm này.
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
            {profile.health_conditions && (
              <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">
                {profile.health_conditions}
              </p>
            )}
            <p className="mt-3 text-sm text-primary">Xem chi tiết</p>
          </Link>
          {onEdit && onDelete && (
            <div className="flex gap-2 border-t pt-3">
              <Button
                variant="outline"
                size="sm"
                disabled={Boolean(deleting)}
                onClick={() => onEdit(profile)}
              >
                Sửa
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={Boolean(deleting)}
                onClick={() => onDelete(profile.id)}
              >
                {deleting === profile.id ? "Đang xóa..." : "Xóa"}
              </Button>
            </div>
          )}
        </Card>
      ))}
    </div>
  )
}
