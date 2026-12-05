"use client"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { useResource } from "@/lib/hooks/use-resource"
import { resolveProfileAvatar } from "@/lib/services/care-group/avatars"

export function ProfileAvatar({
  name,
  src,
  className,
}: {
  name: string
  src?: string
  className?: string
}) {
  const avatar = useResource(
    src || null,
    resolveProfileAvatar,
    "Không thể tải ảnh đại diện"
  )
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0])
      .join("")
      .toUpperCase() || "?"

  return (
    <Avatar className={className}>
      <AvatarImage src={avatar.data || undefined} alt={name} />
      <AvatarFallback>{initials}</AvatarFallback>
    </Avatar>
  )
}
