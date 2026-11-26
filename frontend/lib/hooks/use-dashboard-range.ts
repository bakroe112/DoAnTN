"use client"

import { errorMessage, UserFacingError } from "@/lib/utils/error-message"
import { useMemo, useState } from "react"
import type { ReportRange } from "../types/dashboard"
import { addDays, presetRange, validateReportRange } from "../dashboard/dates"

export function useDashboardRange(today: string) {
  const [preset, setPreset] = useState("7")
  const [custom, setCustom] = useState<ReportRange>(() => presetRange(7, today))
  const [from, setFrom] = useState(custom.from)
  const [to, setTo] = useState(addDays(custom.until, -1))
  const [error, setError] = useState<string | null>(null)
  const range = useMemo(
    () => (preset === "custom" ? custom : presetRange(Number(preset), today)),
    [preset, custom, today]
  )
  function changePreset(value: string) {
    setError(null)
    if (value === "custom") {
      setCustom(range)
      setFrom(range.from)
      setTo(addDays(range.until, -1))
    }
    setPreset(value)
  }
  function apply() {
    try {
      if (!to) throw new UserFacingError("Vui lòng chọn ngày kết thúc.")
      const next = validateReportRange({ from, until: addDays(to, 1) }, today)
      setCustom(next)
      setError(null)
    } catch (cause) {
      setError(errorMessage(cause, "Khoảng ngày không hợp lệ."))
    }
  }
  return { preset, changePreset, from, setFrom, to, setTo, range, error, apply }
}
