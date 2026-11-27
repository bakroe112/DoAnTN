import type { ElderHealthSummary } from "@/lib/types/dashboard-detail"
import { ReportTable } from "./ReportTable"
import { DrugSummaryDetails } from "./DrugSummaryDetails"
import { Callout } from "@/src/components/shared/callout"

const conditionLabels = {
  active: "Đang mắc",
  controlled: "Đã kiểm soát",
  resolved: "Đã khỏi",
}
export function ElderHealthDetails({ person }: { person: ElderHealthSummary }) {
  return (
    <>
      <section className="space-y-2">
        <h3 className="font-semibold">Dị ứng và phản ứng thuốc</h3>
        {person.allergyStatus === "unknown" ? (
          <Callout>
            <p>Chưa cập nhật dị ứng.</p>
          </Callout>
        ) : person.allergyStatus === "none" ? (
          <Callout tone="success">
            <p>Không ghi nhận dị ứng.</p>
          </Callout>
        ) : (
          <ReportTable
            caption="Danh sách dị ứng"
            firstColumn="Thuốc / chất gây dị ứng"
            columns={["Phản ứng"]}
            rows={person.allergies.map((allergy, index) => ({
              key: String(index),
              label: allergy.name,
              values: [allergy.reaction || "Chưa cập nhật"],
            }))}
          />
        )}
      </section>
      <ReportTable
        caption="Bệnh lý và bệnh nền"
        firstColumn="Bệnh lý"
        columns={["Trạng thái", "Bệnh nền / mạn tính", "Ghi chú"]}
        rows={person.conditions.map((condition) => ({
          key: condition.id,
          label: condition.name,
          values: [
            conditionLabels[condition.status],
            condition.is_chronic ? "Có" : "Không",
            condition.notes || "-",
          ],
        }))}
      />
      {!person.conditions.length && (
        <p className="text-sm text-muted-foreground">Chưa cập nhật bệnh lý.</p>
      )}
      <DrugSummaryDetails drugs={person.drugs} />
    </>
  )
}
