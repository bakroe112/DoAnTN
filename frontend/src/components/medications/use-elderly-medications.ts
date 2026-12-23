import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { Medication, MedicationLog } from "@/lib/types/medication"
import { medicationService } from "@/lib/services/medication"
import {
  buildScheduledDoses,
  medicationDateKey,
} from "@/lib/medication-doses"

//  Align updates to each minute so 00:00 changes the day without a page reload.
function subscribeMedicationClock(onTick: (now: Date) => void, onRefresh: () => void) {
  let day = medicationDateKey(new Date())
  let refreshAfterRollover = false
  let timer: ReturnType<typeof setTimeout>
  const tick = () => {
    const now = new Date()
    onTick(now)
    const nextDay = medicationDateKey(now)
    const dayChanged = nextDay !== day
    if (dayChanged || refreshAfterRollover) {
      onRefresh()
    }
    //  Reload once more after the midnight database job has had time to commit.
    refreshAfterRollover = dayChanged
    day = nextDay
    timer = setTimeout(tick, 60_000 - (+now % 60_000))
  }
  const resume = () => {
    if (document.visibilityState !== "visible") return
    const now = new Date()
    day = medicationDateKey(now)
    onTick(now)
    onRefresh()
  }
  timer = setTimeout(tick, 60_000 - (Date.now() % 60_000))
  window.addEventListener("focus", resume)
  document.addEventListener("visibilitychange", resume)
  return () => {
    clearTimeout(timer)
    window.removeEventListener("focus", resume)
    document.removeEventListener("visibilitychange", resume)
  }
}

export function useElderlyMedications(elderlyId: string) {
  const [medications, setMedications] = useState<Medication[]>([])
  const [logs, setLogs] = useState<MedicationLog[]>([])
  const [loading, setLoading] = useState(true)
  const [now, setNow] = useState(() => new Date())
  const [error, setError] = useState<string | null>(null)
  const [loadedElderlyId, setLoadedElderlyId] = useState<string | null>(null)
  const mounted = useRef(false)
  const requestId = useRef(0)

  const fetchData = useCallback(() => {
    const request = ++requestId.current
    const isCurrent = () => mounted.current && request === requestId.current
    return Promise.all([
      medicationService.getMedicationsByElderlyId(elderlyId),
      medicationService.getLogsByElderlyId(elderlyId),
    ])
      .then(([meds, history]) => {
        if (isCurrent()) {
          setMedications(meds)
          setLogs(history)
          setError(null)
          setNow(new Date())
          setLoadedElderlyId(elderlyId)
        }
      })
      .catch(() => {
        if (isCurrent()) {
          setMedications([])
          setLogs([])
          setError(
            "Không thể tải thuốc và lịch sử uống thuốc. Vui lòng thử lại."
          )
          setLoadedElderlyId(elderlyId)
        }
      })
      .finally(() => {
        if (isCurrent()) setLoading(false)
      })
  }, [elderlyId])

  useEffect(() => {
    mounted.current = true
    void fetchData()
    const stopClock = subscribeMedicationClock(setNow, () => void fetchData())
    return () => {
      mounted.current = false
      stopClock()
    }
  }, [fetchData])

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    await fetchData()
  }, [fetchData])

  const doses = useMemo(
    () => buildScheduledDoses(medications, logs, now, elderlyId),
    [medications, logs, now, elderlyId]
  )
  const current = loadedElderlyId === elderlyId
  return {
    medications: current ? medications : [],
    logs: current ? logs : [],
    doses: current ? doses : [],
    now,
    loading: loading || !current,
    error: current ? error : null,
    reload,
  }
}
