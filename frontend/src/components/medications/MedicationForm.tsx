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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/src/components/ui/dialog"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Textarea } from "@/src/components/ui/textarea"
import { Label } from "@/src/components/ui/label"
import { useMedicationForm } from "./medication-form-state"
import { MedicationScheduleFields } from "./MedicationScheduleFields"

interface MedicationFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  medication?: Medication | null
  onSubmit: (data: CreateMedicationPayload) => Promise<void>
  elderlyProfiles: ElderlyProfile[]
  selectedElderlyId: string
}

//  Mỗi lần mở form đều có dữ liệu ban đầu mới.
export function MedicationForm(props: MedicationFormProps) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.open && (
        <MedicationFormContent key={props.medication?.id ?? "new"} {...props} />
      )}
    </Dialog>
  )
}

function MedicationFormContent({
  medication,
  onOpenChange,
  onSubmit,
  elderlyProfiles,
  selectedElderlyId,
}: MedicationFormProps) {
  const {
    formData,
    setFormData,
    errors,
    loading,
    submit,
    addSchedule,
    removeSchedule,
    updateSchedule,
  } = useMedicationForm(medication, elderlyProfiles, selectedElderlyId)
  return (
    <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
      <DialogHeader>
        <DialogTitle>
          {medication ? "Sửa thông tin thuốc" : "Thêm thuốc mới"}
        </DialogTitle>
        <DialogDescription>
          Điền thông tin thuốc và lịch uống cho người cao tuổi được chọn
        </DialogDescription>
      </DialogHeader>
      <form
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault()
          if (await submit(onSubmit)) onOpenChange(false)
        }}
      >
        <fieldset disabled={loading} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="medication-elderly">Người cao tuổi *</Label>
            <select
              id="medication-elderly"
              value={formData.elderly_id}
              disabled={!!medication}
              onChange={(e) =>
                setFormData({ ...formData, elderly_id: e.target.value })
              }
              aria-invalid={!!errors.elderly_id}
              className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="">Chọn người cao tuổi</option>
              {elderlyProfiles.map((elderly) => (
                <option key={elderly.id} value={elderly.id}>
                  {elderly.full_name}
                </option>
              ))}
            </select>
            {errors.elderly_id && (
              <p className="text-sm text-destructive">{errors.elderly_id}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="name">Tên thuốc *</Label>
            <Input
              id="name"
              value={formData.name}
              placeholder="VD: Aspirin 100mg"
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              aria-invalid={!!errors.name}
            />
            {errors.name && (
              <p className="text-sm text-destructive">{errors.name}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="dosage">Liều lượng *</Label>
            <Input
              id="dosage"
              value={formData.dosage}
              placeholder="VD: 1 viên"
              onChange={(e) =>
                setFormData({ ...formData, dosage: e.target.value })
              }
              aria-invalid={!!errors.dosage}
            />
            {errors.dosage && (
              <p className="text-sm text-destructive">{errors.dosage}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="instructions">Hướng dẫn sử dụng *</Label>
            <Textarea
              id="instructions"
              value={formData.instructions}
              placeholder="VD: Uống sau bữa ăn sáng"
              rows={3}
              onChange={(e) =>
                setFormData({ ...formData, instructions: e.target.value })
              }
              aria-invalid={!!errors.instructions}
            />
            {errors.instructions && (
              <p className="text-sm text-destructive">{errors.instructions}</p>
            )}
          </div>
          <MedicationScheduleFields
            schedules={formData.schedules}
            errors={errors}
            add={addSchedule}
            remove={removeSchedule}
            update={updateSchedule}
          />
        </fieldset>
        {errors.submit && (
          <p role="alert" className="text-sm text-destructive">
            {errors.submit}
          </p>
        )}
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            disabled={loading}
            onClick={() => onOpenChange(false)}
          >
            Hủy
          </Button>
          <Button type="submit" disabled={loading || !elderlyProfiles.length}>
            {loading ? "Đang lưu..." : medication ? "Cập nhật" : "Thêm thuốc"}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  )
}
