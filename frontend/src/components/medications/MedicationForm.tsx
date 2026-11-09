"use client"

import type {
  Medication,
  CreateMedicationPayload,
} from "@/lib/types/medication"
import type { ElderlyProfile } from "@/lib/types/care-group"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog"
import { Button } from "@/src/components/ui/button"
import { useMedicationForm } from "./medication-form-state"
import { MedicationInfoFields } from "./MedicationInfoFields"
import { MedicationScheduleFields } from "./MedicationScheduleFields"
import { PhaseDateFields } from "./PhaseDateFields"
import { PrnPhaseFields } from "./PrnPhaseFields"
import { MedicationPlanPreview } from "./MedicationPlanPreview"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  medication?: Medication | null
  onSubmit: (data: CreateMedicationPayload) => Promise<void>
  elderlyProfiles: ElderlyProfile[]
  selectedElderlyId: string
}
export function MedicationForm(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.open && (
        <FormContent key={props.medication?.id ?? "new"} {...props} />
      )}
    </Dialog>
  )
}

function FormContent(props: Props) {
  const form = useMedicationForm(props.medication, props.selectedElderlyId)
  const { formData: data, setFormData, loading, error, updatePhase } = form
  return (
    <DialogContent className="max-h-[90vh] w-[calc(100%-1rem)] max-w-3xl overflow-y-auto">
      <DialogHeader>
        <DialogTitle>
          {props.medication ? "Cập nhật kế hoạch thuốc" : "Thêm kế hoạch thuốc"}
        </DialogTitle>
        <DialogDescription>
          Nhập theo toa hoặc hướng dẫn đã có. Thay đổi chỉ áp dụng cho những lần
          uống trong tương lai.
        </DialogDescription>
      </DialogHeader>
      <form
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault()
          if (await form.submit(props.onSubmit)) props.onOpenChange(false)
        }}
      >
        <fieldset disabled={loading} className="space-y-5">
          <MedicationInfoFields
            data={data}
            onChange={setFormData}
            profiles={props.elderlyProfiles}
            editing={!!props.medication}
          />
          {data.phases.map((phase, index) => (
            <section
              key={phase.id ?? index}
              className="space-y-4 rounded-xl border p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">Giai đoạn {index + 1}</h3>
                {data.phases.length > 1 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="destructive-outline"
                    onClick={() =>
                      setFormData({
                        ...data,
                        phases: data.phases.filter((_, i) => i !== index),
                      })
                    }
                  >
                    Bỏ giai đoạn
                  </Button>
                )}
              </div>
              <PhaseDateFields
                phase={phase}
                onChange={(p) => updatePhase(index, p)}
              />
              {data.use_mode === "scheduled" ? (
                <MedicationScheduleFields
                  phase={phase}
                  onChange={(p) => updatePhase(index, p)}
                />
              ) : (
                <PrnPhaseFields
                  phase={phase}
                  onChange={(p) => updatePhase(index, p)}
                />
              )}
            </section>
          ))}
          <Button
            type="button"
            variant="primary-outline"
            onClick={form.addPhase}
          >
            Thêm giai đoạn
          </Button>
          <section className="space-y-3 rounded-xl bg-muted/30 p-4">
            <h3 className="font-semibold">Xem trước kế hoạch</h3>
            <MedicationPlanPreview phases={data.phases} mode={data.use_mode} />
          </section>
        </fieldset>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => props.onOpenChange(false)}
          >
            Hủy
          </Button>
          <Button
            type="submit"
            disabled={loading || !props.elderlyProfiles.length}
          >
            {loading ? "Đang lưu..." : "Lưu kế hoạch"}
          </Button>
        </div>
      </form>
    </DialogContent>
  )
}
