"use client"

import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/browser"
import { Button } from "@/src/components/ui/button"

export default function Page() {
  const router = useRouter()
  return (
    <main className="mx-auto max-w-lg space-y-4 p-8">
      <h1 className="text-page-title">Tài khoản đã bị khóa</h1>
      <p>Vui lòng liên hệ quản trị viên để được hỗ trợ mở lại tài khoản.</p>
      <Button
        onClick={async () => {
          await createClient().auth.signOut()
          router.replace("/auth/signin")
        }}
      >
        Đăng xuất
      </Button>
    </main>
  )
}
