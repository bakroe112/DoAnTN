"use client"

import { useState } from "react"
import { createCareGroup } from "@/lib/services/care-group"
import { errorMessage } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"
import { Input } from "@/src/components/ui/input"
import { Label } from "@/src/components/ui/label"

export function CreateGroupCard({
  onCreated,
}: {
  onCreated: (id: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState("")
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!name.trim() || saving) return
    setSaving(true)
    setError(null)
    try {
      const group = await createCareGroup(name.trim())
      onCreated(group.id)
    } catch (reason) {
      setError(errorMessage(reason, "Không thể tạo nhóm chăm sóc"))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card className="mx-auto w-full max-w-md p-8 text-center">
      <h2 className="text-xl font-semibold">Chào mừng đến ElderCare AI</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        Bạn chưa có nhóm chăm sóc đang hoạt động. Tạo nhóm để bắt đầu quản lý
        người cao tuổi.
      </p>
      {open ? (
        <form onSubmit={submit} className="mt-6 space-y-3 text-left">
          <Label htmlFor="group-name">Tên nhóm</Label>
          <Input
            id="group-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Ví dụ: Gia đình Nguyễn"
            autoFocus
            required
            disabled={saving}
          />
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex gap-2">
            <Button type="submit" disabled={saving || !name.trim()}>
              {saving ? "Đang tạo..." : "Tạo nhóm"}
            </Button>
            <Button
              type="button"
              variant="outline"
              disabled={saving}
              onClick={() => {
                setOpen(false)
                setError(null)
              }}
            >
              Hủy
            </Button>
          </div>
        </form>
      ) : (
        <Button className="mt-6" onClick={() => setOpen(true)}>
          Tạo nhóm chăm sóc
        </Button>
      )}
    </Card>
  )
}
