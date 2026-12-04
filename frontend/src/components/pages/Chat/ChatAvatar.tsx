import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { cn } from "@/lib/utils"

export function ChatAvatar({
  mine = false,
  className,
}: {
  mine?: boolean
  className?: string
}) {
  return (
    <Avatar
      aria-hidden
      className={cn("size-8 border border-border bg-brand-soft", className)}
    >
      <AvatarImage
        src={
          mine
            ? "/images/avatar/user_avatar.png"
            : "/images/avatar/AI_avatar.png"
        }
        alt=""
      />
      <AvatarFallback>{mine ? "B" : "U"}</AvatarFallback>
    </Avatar>
  )
}
