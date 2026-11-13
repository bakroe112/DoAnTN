"use client"

import { useState } from "react"
import type { DrugSummary } from "@/lib/types/dashboard-detail"
import { treatmentLabels } from "@/lib/medication-plan"
import { Button } from "@/src/components/ui/button"
import { ReportTable } from "./ReportTable"
import { ReportLogTable, reportDateTime } from "./ReportLogTable"
import { reportNumber } from "./report-format"

export function DrugSummaryDetails({ drugs }: { drugs: DrugSummary[] }) {
  const [selected, setSelected] = useState<string | null>(null)
  const drug = drugs.find((item) => item.id === selected)
  return (
    <div className="space-y-4">
      <ReportTable
        caption="Thống kê theo tên thuốc"
        firstColumn="Tên thuốc"
        columns={[
          "Trạng thái hiện tại",
          "Số lần đã uống",
          "Lần uống gần nhất",
          "Lịch sử",
        ]}
        rows={drugs.map((item) => ({
          key: item.id,
          label: item.name,
          values: [
            item.statuses.map((status) => treatmentLabels[status]).join(", ") ||
              "Chỉ có lịch sử",
            reportNumber(item.taken),
            reportDateTime(item.lastTaken),
            <Button
              key="history"
              size="sm"
              variant="outline"
              aria-label={`Xem lịch sử ${item.name}`}
              onClick={() => setSelected(item.id)}
            >
              Xem lịch sử
            </Button>,
          ],
        }))}
      />
      {drug && (
        <ReportLogTable
          key={drug.id}
          logs={drug.logs}
          caption={`Lịch sử ${drug.name}`}
        />
      )}
    </div>
  )
}
