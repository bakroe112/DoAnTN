import { useState } from "react"
import type { Medication, ScheduledDose } from "@/lib/types/medication"
import { Input } from "@/src/components/ui/input"
import { MedicationCard } from "./MedicationCard"
import { EmptyState } from "@/src/components/ui/resource-state"

interface Props {
  medications: Medication[]
  doses: ScheduledDose[]
  now: Date
  canManage: boolean
  onEdit: (medication: Medication) => void
  onDelete: (medication: Medication) => void
  onRecord: (dose: ScheduledDose) => void
  onChanged: () => Promise<void>
}

export function MedicationList({
  medications,
  doses,
  now,
  canManage,
  onEdit,
  onDelete,
  onRecord,
  onChanged,
}: Props) {
  const [search, setSearch] = useState("")
  const filtered = medications.filter((med) =>
    med.name.toLowerCase().includes(search.toLowerCase())
  )
  return (
    <>
      <Input
        type="search"
        aria-label="Tìm kiếm thuốc"
        placeholder="Tìm kiếm thuốc..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      {filtered.length ? (
        <div className="grid mt-4 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((medication) => (
            <MedicationCard
              key={medication.id}
              medication={medication}
              doses={doses.filter(
                (dose) => dose.medication_id === medication.id
              )}
              now={now}
              canManage={canManage}
              onEdit={onEdit}
              onDelete={() => onDelete(medication)}
              onRecord={onRecord}
              onChanged={onChanged}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          className="py-12 text-center"
          description={
            search
              ? "Không tìm thấy thuốc phù hợp."
              : "Người cao tuổi này chưa có thuốc."
          }
        />
      )}
    </>
  )
}
