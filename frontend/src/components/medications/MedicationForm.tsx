"use client"

import { Cancel01Icon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import type {
  Medication,
  CreateMedicationPayload,
} from "@/lib/types/medication"
import type { ElderlyProfile } from "@/lib/types/care-group"
import {
  PersistentDialog,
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
import { FeedbackMessage } from "@/src/components/ui/feedback-message"
import { FormActions } from "@/src/components/ui/form-actions"

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  medication?: Medication | null
  onSubmit: (data: CreateMedicationPayload) => Promise<void>
  elderlyProfiles: ElderlyProfile[]
  selectedElderlyId: string
  canManage: boolean
  addPackage: boolean
}
export function MedicationForm(props: Props) {
  return (
    <PersistentDialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.open && (
        <FormContent
          key={props.medication?.id ?? String(props.addPackage)}
          {...props}
        />
      )}
    </PersistentDialog>
  )
}

function FormContent(props: Props) {
  const form = useMedicationForm(
    props.medication,
    props.selectedElderlyId,
    props.addPackage
  )
  const { formData: data, setFormData, loading, error, updatePhase } = form
  const isPackage = data.package_contents !== undefined
  const title = isPackage ? "toa / gói thuốc" : "kế hoạch thuốc"
  return (
    <DialogContent className="max-w-3xl">
      <DialogHeader>
        <DialogTitle>
          {props.medication ? "Cập nhật" : "Thêm"} {title}
        </DialogTitle>
        <DialogDescription>
          {isPackage
            ? "Ghi chung các thuốc được hướng dẫn uống cùng một lần. Nhập lịch và lượng dùng theo toa hoặc nhãn gói."
            : "Nhập theo toa hoặc hướng dẫn đã có. Thay đổi chỉ áp dụng cho những lần uống trong tương lai."}
        </DialogDescription>
      </DialogHeader>
      <form
        className="space-y-5"
        onSubmit={async (e) => {
          e.preventDefault()
          if (!props.canManage) return
          if (await form.submit(props.onSubmit)) props.onOpenChange(false)
        }}
      >
        {!props.canManage && (
          <FeedbackMessage variant="info">
            Chưa thể chỉnh sửa hoặc lưu kế hoạch. Thông tin đang nhập vẫn được
            giữ lại.
          </FeedbackMessage>
        )}
        <fieldset
          disabled={loading || !props.canManage}
          className="space-y-5"
        >
          <MedicationInfoFields
            data={data}
            onChange={setFormData}
            profiles={props.elderlyProfiles}
            editing={!!props.medication}
          />
          {data.phases.map((phase, index) => (
            <section
              key={phase.id ?? index}
              className="space-y-4 rounded-card border p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">Giai đoạn {index + 1}</h3>
                {data.phases.length > 1 && (
                  <IconButton
                    type="button"
                    size="icon-sm"
                    variant="destructive-outline"
                    onClick={() =>
                      setFormData({
                        ...data,
                        phases: data.phases.filter((_, i) => i !== index),
                      })
                    }
                    icon={Cancel01Icon}
                    label={`Bỏ giai đoạn ${index + 1}`}
                  />
                )}
              </div>
              <PhaseDateFields
                phase={phase}
                onChange={(p) => updatePhase(index, p)}
              />
              {data.use_mode === "scheduled" ? (
                <MedicationScheduleFields
                  phase={phase}
                  isPackage={isPackage}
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
          <section className="space-y-3 rounded-xl bg-surface-secondary p-4">
            <h3 className="font-semibold">Xem trước kế hoạch</h3>
            <MedicationPlanPreview phases={data.phases} mode={data.use_mode} />
          </section>
        </fieldset>
        <FeedbackMessage>{error}</FeedbackMessage>
        <FormActions
          busy={loading}
          disabled={
            loading || !props.canManage || !props.elderlyProfiles.length
          }
          confirmLabel="Lưu kế hoạch"
          busyLabel="Đang lưu..."
          onCancel={() => props.onOpenChange(false)}
          className="flex justify-end gap-3"
        />
      </form>
    </DialogContent>
  )
}
