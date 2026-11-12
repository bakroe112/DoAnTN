import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import type { Medication, MedicationLog } from "@/lib/types/medication"
import { medicationService } from "@/lib/services/medication"
import {
  buildScheduledDoses,
  subscribeMedicationClock,
} from "@/lib/medication-doses"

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
