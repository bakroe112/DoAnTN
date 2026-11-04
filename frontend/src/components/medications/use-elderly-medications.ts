import { useCallback, useEffect, useRef, useState } from "react"
import type { Medication, MedicationLog } from "@/lib/types/medication"
import { medicationService } from "@/lib/services/medication"

export function useElderlyMedications(elderlyId: string) {
  const [medications, setMedications] = useState<Medication[]>([])
  const [logs, setLogs] = useState<MedicationLog[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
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
        }
      })
      .catch(() => {
        if (isCurrent()) {
          setMedications([])
          setLogs([])
          setError(
            "Không thể tải thuốc và lịch sử uống thuốc. Vui lòng thử lại."
          )
        }
      })
      .finally(() => {
        if (isCurrent()) setLoading(false)
      })
  }, [elderlyId])

  useEffect(() => {
    mounted.current = true
    void fetchData()
    return () => {
      mounted.current = false
    }
  }, [fetchData])

  const reload = useCallback(async () => {
    setLoading(true)
    setError(null)
    await fetchData()
  }, [fetchData])

  return { medications, logs, loading, error, reload }
}
