"use client"

import { useState } from "react"
import { BubbleChatIcon } from "@hugeicons/core-free-icons"
import { useRouter } from "next/navigation"
import { IconButton } from "@/src/components/ui/icon-button"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/src/components/ui/dialog"
import { AdminMessageForm } from "@/src/components/messages/AdminContactMessages"

export function AdminContactDialog({ id, name }: { id: string; name: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger render={
      <IconButton icon={BubbleChatIcon} label={"Nhắn tin cho " + name} size="icon-lg"
        variant="ghost" className="rounded-full text-muted-foreground" />
    } />
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Nhắn tin cho {name}</DialogTitle>
        <DialogDescription>Người dùng có thể trả lời trong hộp thư Hestia.</DialogDescription>
      </DialogHeader>
      <AdminMessageForm destination={{ recipient: id }} onSent={(thread) => {
        setOpen(false)
        router.push("/admin/messages/" + thread)
      }} />
    </DialogContent>
  </Dialog>
}
