"use client"

import { useState } from "react"
import type { MedicationGroup } from "@/lib/types/dashboard-detail"
import { drugKey, drugName } from "@/lib/dashboard/drugs"
import { medicationLabels } from "@/lib/types/dashboard"
import { NativeSelect } from "@/src/components/ui/native-select"
import { ReportTable } from "./ReportTable"
import { ReportLogTable } from "./ReportLogTable"
import { reportNumber } from "./report-format"

export function MedicationGroupDetails({ group }: { group: MedicationGroup }) {
  const [drug, setDrug] = useState("")
  const [status, setStatus] = useState("")
  const names = new Map(
    group.logs.map((log) => [
      drugKey(log.medication_name || ""),
      drugName(log.medication_name || "") || "Chưa có tên",
    ])
  )
  const statuses = ["TAKEN", "SKIPPED", "MISSED", "PENDING"]
  const filtered = group.logs.filter(
    (log) =>
      (!drug || drugKey(log.medication_name || "") === drug) &&
      (!status || log.status === status)
  )
  return (
    <>
      <ReportTable
        caption="Tổng hợp theo tên thuốc"
        firstColumn="Thuốc"
        columns={medicationLabels}
        rows={[...names].map(([key, name]) => {
          const logs = group.logs.filter(
            (log) => drugKey(log.medication_name || "") === key
          )
          return {
            key,
            label: name,
            values: [
              ...statuses.map((value) =>
                reportNumber(logs.filter((log) => log.status === value).length)
              ),
              reportNumber(logs.length),
            ],
          }
        })}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          Thuốc
          <NativeSelect
            aria-label="Lọc theo thuốc"
            value={drug}
            onChange={(event) => setDrug(event.target.value)}
          >
            <option value="">Tất cả thuốc</option>
            {[...names].map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </NativeSelect>
        </label>
        <label className="space-y-1 text-sm">
          Trạng thái
          <NativeSelect
            aria-label="Lọc trạng thái dùng thuốc"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">Tất cả trạng thái</option>
            {statuses.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </NativeSelect>
        </label>
      </div>
      <ReportLogTable key={`${drug}:${status}`} logs={filtered} />
    </>
  )
}
