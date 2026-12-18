"use client"

import { useId } from "react"
import { Switch } from "@/src/components/ui/switch"

type Props = {
  name: string
  enabled: boolean
  available: boolean
  busy: boolean
  onChange: (enabled: boolean) => void
}

export function MedicationChatSwitch({
  name,
  enabled,
  available,
  busy,
  onChange,
}: Props) {
  const helpId = useId()

  return (
    <div className="flex items-center justify-between gap-3">
      <div>
        <p className="text-sm font-medium">Nhắc uống thuốc</p>
        <p id={helpId} className="text-sm text-muted-foreground">
          {available
            ? "Gửi lời nhắc của các nhóm đã chọn qua kênh này."
            : "Kênh nhắc thuốc chưa sẵn sàng."}
        </p>
      </div>
      <Switch
        aria-label={`Nhắc uống thuốc qua ${name}`}
        aria-describedby={helpId}
        checked={enabled}
        disabled={busy || (!available && !enabled)}
        onCheckedChange={onChange}
      />
    </div>
  )
}
