"use client"

//  ElderlyFormDialog - dialog tao/chinh sua nguoi cao tuoi

import { useState, useEffect } from "react"
import type {
  ElderlyProfile,
  CreateElderlyPayload,
  UpdateElderlyPayload,
} from "@/lib/types/care-group"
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

interface ElderlyFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  groupId: string
  elderly?: ElderlyProfile | null
  onSubmit: (
    data: CreateElderlyPayload | UpdateElderlyPayload
  ) => Promise<void>
}

export function ElderlyFormDialog({
  open,
  onOpenChange,
  groupId,
  elderly,
  onSubmit,
}: ElderlyFormDialogProps) {
  const [loading, setLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const [formData, setFormData] = useState({
    full_name: "",
    date_of_birth: "",
    gender: "",
    phone: "",
    address: "",
    notes: "",
    health_conditions: "",
    emergency_contact: "",
  })

  useEffect(() => {
    if (elderly) {
      setFormData({
        full_name: elderly.full_name,
        date_of_birth: elderly.date_of_birth ?? "",
        gender: elderly.gender,
        phone: elderly.phone,
        address: elderly.address,
        notes: elderly.notes,
        health_conditions: elderly.health_conditions,
        emergency_contact: elderly.emergency_contact,
      })
    } else {
      setFormData({
        full_name: "",
        date_of_birth: "",
        gender: "",
        phone: "",
        address: "",
        notes: "",
        health_conditions: "",
        emergency_contact: "",
      })
    }
    setErrors({})
  }, [elderly, open])

  function validate(): boolean {
    const e: Record<string, string> = {}
    if (!formData.full_name.trim()) e.full_name = "Ten khong duoc de trong"
    setErrors(e)
    return Object.keys(e).length === 0
  }

  async function handleSubmit(ev: React.FormEvent) {
    ev.preventDefault()
    if (!validate()) return

    setLoading(true)
    try {
      const payload: CreateElderlyPayload | UpdateElderlyPayload = elderly
        ? {
            full_name: formData.full_name,
            date_of_birth: formData.date_of_birth || null,
            gender: formData.gender,
            phone: formData.phone,
            address: formData.address,
            notes: formData.notes,
            health_conditions: formData.health_conditions,
            emergency_contact: formData.emergency_contact,
          }
        : {
            care_group_id: groupId,
            full_name: formData.full_name,
            date_of_birth: formData.date_of_birth || null,
            gender: formData.gender,
            phone: formData.phone,
            address: formData.address,
            notes: formData.notes,
            health_conditions: formData.health_conditions,
            emergency_contact: formData.emergency_contact,
          }
      await onSubmit(payload)
      onOpenChange(false)
    } catch (err) {
      setErrors({
        submit: err instanceof Error ? err.message : "Co loi xay ra",
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {elderly ? "Sua thong tin nguoi cao tuoi" : "Them nguoi cao tuoi"}
          </DialogTitle>
          <DialogDescription>
            Dien day du thong tin ve nguoi cao tuoi trong nhom cham soc
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/*  Ten */}
          <div className="space-y-2">
            <Label htmlFor="full_name">Ten *</Label>
            <Input
              id="full_name"
              value={formData.full_name}
              onChange={(e) =>
                setFormData({ ...formData, full_name: e.target.value })
              }
              placeholder="VD: Nguyen Van A"
              aria-invalid={!!errors.full_name}
            />
            {errors.full_name && (
              <p className="text-sm text-destructive">{errors.full_name}</p>
            )}
          </div>

          {/*  Ngay sinh + Gioi tinh */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="date_of_birth">Ngay sinh</Label>
              <Input
                id="date_of_birth"
                type="date"
                value={formData.date_of_birth}
                onChange={(e) =>
                  setFormData({ ...formData, date_of_birth: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="gender">Gioi tinh</Label>
              <select
                id="gender"
                value={formData.gender}
                onChange={(e) =>
                  setFormData({ ...formData, gender: e.target.value })
                }
                className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm"
              >
                <option value="">Chon</option>
                <option value="male">Nam</option>
                <option value="female">Nu</option>
                <option value="other">Khac</option>
              </select>
            </div>
          </div>

          {/*  Dien thoai + Lien lac khan cap */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="phone">Dien thoai</Label>
              <Input
                id="phone"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                placeholder="0xxx xxx xxx"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="emergency_contact">Lien lac khan cap</Label>
              <Input
                id="emergency_contact"
                value={formData.emergency_contact}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    emergency_contact: e.target.value,
                  })
                }
                placeholder="Ten + SDT"
              />
            </div>
          </div>

          {/*  Dia chi */}
          <div className="space-y-2">
            <Label htmlFor="address">Dia chi</Label>
            <Textarea
              id="address"
              value={formData.address}
              onChange={(e) =>
                setFormData({ ...formData, address: e.target.value })
              }
              rows={2}
            />
          </div>

          {/*  Tinh trang suc khoe */}
          <div className="space-y-2">
            <Label htmlFor="health_conditions">Tinh trang suc khoe</Label>
            <Textarea
              id="health_conditions"
              value={formData.health_conditions}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  health_conditions: e.target.value,
                })
              }
              placeholder="Benh man tinh, di ung, ..."
              rows={2}
            />
          </div>

          {/*  Ghi chu */}
          <div className="space-y-2">
            <Label htmlFor="notes">Ghi chu</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
              rows={2}
            />
          </div>

          {errors.submit && (
            <p className="text-sm text-destructive">{errors.submit}</p>
          )}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Huy
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Dang luu..." : elderly ? "Cap nhat" : "Them moi"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
