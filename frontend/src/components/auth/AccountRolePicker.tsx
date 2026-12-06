import type { AccountRole } from "@/lib/types/caregiver"

export function AccountRolePicker({
  value,
  onChange,
  disabled,
}: {
  value: AccountRole | null
  onChange: (value: AccountRole) => void
  disabled: boolean
}) {
  return (
    <fieldset disabled={disabled} className="space-y-2">
      <legend className="mb-2 text-sm font-medium">
        Bạn muốn đăng ký với vai trò nào?
      </legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {(
          [
            ["owner", "Owner", "Tài khoản người quản lý chăm sóc"],
            [
              "caregiver",
              "Caregiver",
              "Thêm hồ sơ kinh nghiệm và chứng chỉ chăm sóc",
            ],
          ] as const
        ).map(([role, label, description]) => (
          <label
            key={role}
            className={`cursor-pointer rounded-card border p-3 text-sm ${value === role ? "border-primary bg-primary/5" : "border-border"}`}
          >
            <span className="flex items-center gap-2 font-medium">
              <input
                type="radio"
                name="account-role"
                value={role}
                checked={value === role}
                onChange={() => onChange(role)}
                required
                className="accent-primary"
              />
              {label}
            </span>
            <span className="mt-1 block text-xs text-muted-foreground">
              {description}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
