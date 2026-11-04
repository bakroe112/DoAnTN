import { useState } from "react"
import type { Medication } from "@/lib/types/medication"
import { Input } from "@/src/components/ui/input"
import { MedicationCard } from "./MedicationCard"

interface Props {
  medications: Medication[]
  canManage: boolean
  onEdit: (medication: Medication) => void
  onDelete: (medication: Medication) => void
  onRecord: (medication: Medication) => void
}

export function MedicationList({
  medications,
  canManage,
  onEdit,
  onDelete,
  onRecord,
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
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((medication) => (
            <MedicationCard
              key={medication.id}
              medication={medication}
              canManage={canManage}
              onEdit={onEdit}
              onDelete={() => onDelete(medication)}
              onStatusUpdate={() => onRecord(medication)}
            />
          ))}
        </div>
      ) : (
        <p className="py-12 text-center text-sm text-muted-foreground">
          {search
            ? "Không tìm thấy thuốc phù hợp."
            : "Người cao tuổi này chưa có thuốc."}
        </p>
      )}
    </>
  )
}
