"use client"

import { useState } from "react"
import { useCommunityAction } from "@/lib/hooks/use-community"
import { UserFacingError } from "@/lib/utils/error-message"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { NativeSelect } from "@/src/components/ui/native-select"
import { FormField } from "@/src/components/ui/form-field"
import { ActionError } from "./CommunityShared"

export function CreateAccount({ onCreated }: { onCreated: () => void }) {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [role, setRole] = useState("owner")
  const [success, setSuccess] = useState(false)
  const action = useCommunityAction()
  return (
    <details className="card-background rounded-card border bg-card p-4">
      <summary className="cursor-pointer font-semibold">Tạo tài khoản</summary>
      <form
        className="mt-4 space-y-3"
        onSubmit={async (e) => {
          e.preventDefault()
          setSuccess(false)
          if (
            await action.run(async () => {
              const response = await fetch("/api/admin/accounts", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, password, role }),
              })
              const result = await response.json()
              if (!response.ok) throw new UserFacingError(result.error || "Không thể tạo tài khoản")
              setName("")
              setEmail("")
              setPassword("")
              onCreated()
            })
          )
            setSuccess(true)
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Họ tên">
            <Input required maxLength={200} value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <FormField label="Email">
            <Input required type="email" autoComplete="off" value={email} onChange={(e) => setEmail(e.target.value)} />
          </FormField>
          <FormField label="Loại tài khoản">
            <NativeSelect value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="owner">Người nhà</option>
              <option value="caregiver">Người chăm sóc</option>
            </NativeSelect>
          </FormField>
          <FormField label="Mật khẩu ban đầu">
            <Input
              required
              type="password"
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </FormField>
        </div>
        <p className="text-sm text-muted-foreground">
          Mật khẩu ít nhất 8 ký tự, có chữ hoa và chữ số. Chuyển thông tin đăng nhập trực tiếp cho chủ tài khoản.
        </p>
        <ActionError error={action.error} />
        {success && (
          <p role="status" className="text-sm text-success-ink">
            Đã tạo tài khoản.
          </p>
        )}
        <Button type="submit" disabled={action.busy}>
          Tạo tài khoản
        </Button>
      </form>
    </details>
  )
}
