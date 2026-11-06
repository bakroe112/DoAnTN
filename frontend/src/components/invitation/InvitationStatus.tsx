import Link from "next/link"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"

const messages = {
  not_found: ["Không tìm thấy lời mời", "Đường dẫn lời mời không hợp lệ."],
  expired: ["Lời mời đã hết hạn", "Vui lòng yêu cầu chủ nhóm gửi lời mời mới."],
  revoked: ["Lời mời đã bị thu hồi", "Chủ nhóm đã thu hồi lời mời này."],
  accepted: [
    "Lời mời đã được chấp nhận",
    "Bạn có thể về Dashboard để xem các nhóm đang tham gia.",
  ],
  wrong_email: [
    "Email không khớp",
    "Vui lòng đăng xuất và đăng nhập bằng email được mời.",
  ],
}

export function InvitationStatus({
  state,
  children,
}: {
  state: keyof typeof messages
  children?: React.ReactNode
}) {
  const [title, message] = messages[state]
  return (
    <Card className="w-full max-w-md p-8 text-center">
      <h1 className="text-xl font-semibold">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{message}</p>
      {children}
      <Link href="/">
        <Button variant="outline" className="mt-6">
          Về Dashboard
        </Button>
      </Link>
    </Card>
  )
}
