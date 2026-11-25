"use client"

import { Clock01Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useState } from "react"
import type { DrugSummary } from "@/lib/types/dashboard-detail"
import { treatmentLabels } from "@/lib/medication-plan"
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
            <IconButton
              key="history"
              size="icon-sm"
              variant="outline"
              onClick={() => setSelected(item.id)}
              icon={Clock01Icon}
              label={`Xem lịch sử ${item.name}`}
            />,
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
