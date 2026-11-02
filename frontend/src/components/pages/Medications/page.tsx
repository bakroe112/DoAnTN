"use client"

import { useState, useEffect } from "react"
import type {
  Medication,
  MedicationLog,
  MedicationStatus,
  CreateMedicationPayload,
} from "@/lib/types/medication"
import { medicationService } from "@/lib/services/medication"
import { Button } from "@/src/components/ui/button"
import { Input } from "@/src/components/ui/input"
import { Skeleton } from "@/src/components/ui/skeleton"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Add01Icon,
  Medicine02Icon,
  Search01Icon,
  Calendar03Icon,
} from "@hugeicons/core-free-icons"
import { MedicationCard } from "@/src/components/medications/MedicationCard"
import { MedicationForm } from "@/src/components/medications/MedicationForm"
import { MedicationLogView } from "@/src/components/medications/MedicationLogView"
import { DeleteConfirmDialog } from "@/src/components/medications/DeleteConfirmDialog"
import { StatusUpdateDialog } from "@/src/components/medications/StatusUpdateDialog"

export default function MedicationsPage() {
  const [medications, setMedications] = useState<Medication[]>([])
  const [logs, setLogs] = useState<MedicationLog[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState<"list" | "logs">("list")

  // Form state
  const [formOpen, setFormOpen] = useState(false)
  const [editingMedication, setEditingMedication] = useState<Medication | null>(null)

  // Delete state
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletingMedication, setDeletingMedication] = useState<Medication | null>(null)
  const [deleteLoading, setDeleteLoading] = useState(false)

  // Status update state
  const [statusDialogOpen, setStatusDialogOpen] = useState(false)
  const [updatingMedication, setUpdatingMedication] = useState<Medication | null>(null)
  const [statusLoading, setStatusLoading] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    setLoading(true)
    try {
      const [medsData, logsData] = await Promise.all([
        medicationService.getAllMedications(),
        medicationService.getAllLogs(),
      ])
      setMedications(medsData)
      setLogs(logsData)
    } catch (error) {
      console.error("Failed to load data:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleAddClick = () => {
    setEditingMedication(null)
    setFormOpen(true)
  }

  const handleEditClick = (medication: Medication) => {
    setEditingMedication(medication)
    setFormOpen(true)
  }

  const handleFormSubmit = async (payload: CreateMedicationPayload) => {
    if (editingMedication) {
      await medicationService.updateMedication(editingMedication.id, payload)
    } else {
      await medicationService.createMedication(payload)
    }
    await loadData()
  }

  const handleDeleteClick = (id: string) => {
    const medication = medications.find((m) => m.id === id)
    if (medication) {
      setDeletingMedication(medication)
      setDeleteDialogOpen(true)
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deletingMedication) return

    setDeleteLoading(true)
    try {
      await medicationService.deleteMedication(deletingMedication.id)
      await loadData()
      setDeleteDialogOpen(false)
      setDeletingMedication(null)
    } catch (error) {
      console.error("Failed to delete medication:", error)
    } finally {
      setDeleteLoading(false)
    }
  }

  const handleStatusUpdateClick = (id: string, _status: MedicationStatus) => {
    const medication = medications.find((m) => m.id === id)
    if (medication) {
      setUpdatingMedication(medication)
      setStatusDialogOpen(true)
    }
  }

  const handleStatusUpdateConfirm = async (
    status: MedicationStatus,
    notes?: string
  ) => {
    if (!updatingMedication) return

    setStatusLoading(true)
    try {
      await medicationService.updateMedicationStatus(updatingMedication.id, status)

      // Ghi log lịch sử uống thuốc
      await medicationService.createLog({
        medication_id: updatingMedication.id,
        medication_name: updatingMedication.name,
        scheduled_time: new Date().toISOString(),
        actual_time: status === "TAKEN" ? new Date().toISOString() : undefined,
        status,
        notes,
      })

      await loadData()
      setStatusDialogOpen(false)
      setUpdatingMedication(null)
    } catch (error) {
      console.error("Failed to update status:", error)
    } finally {
      setStatusLoading(false)
    }
  }

  const filteredMedications = medications.filter((med) =>
    med.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  return (
    <div className="flex flex-col h-full">
      {/* Page header */}
      <div className="border-b border-border bg-background px-6 py-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-page-title">Quản lý thuốc</h1>
            <p className="text-meta text-muted-foreground mt-1">
              Theo dõi và quản lý thuốc cho người cao tuổi
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button onClick={handleAddClick}>
              <HugeiconsIcon icon={Add01Icon} />
              Thêm thuốc
            </Button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mt-4">
          <button
            onClick={() => setActiveTab("list")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "list"
                ? "bg-primary text-primary-foreground"
                : "bg-muted/50 text-muted-foreground hover:bg-muted"
            }`}
          >
            <HugeiconsIcon icon={Medicine02Icon} className="h-4 w-4" />
            Danh sách thuốc
          </button>
          <button
            onClick={() => setActiveTab("logs")}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              activeTab === "logs"
                ? "bg-primary text-primary-foreground"
                : "bg-muted/50 text-muted-foreground hover:bg-muted"
            }`}
          >
            <HugeiconsIcon icon={Calendar03Icon} className="h-4 w-4" />
            Lịch sử uống thuốc
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        {activeTab === "list" && (
          <div className="space-y-6">
            {/* Search */}
            <div className="relative">
              <HugeiconsIcon
                icon={Search01Icon}
                className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground"
              />
              <Input
                type="search"
                placeholder="Tìm kiếm thuốc..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Medications list */}
            {loading ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-64 rounded-2xl" />
                ))}
              </div>
            ) : filteredMedications.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <div className="rounded-full bg-muted p-3 mb-4">
                  <HugeiconsIcon
                    icon={Medicine02Icon}
                    className="h-8 w-8 text-muted-foreground"
                  />
                </div>
                <h3 className="text-lg font-semibold mb-2">
                  {searchQuery ? "Không tìm thấy thuốc" : "Chưa có thuốc nào"}
                </h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {searchQuery
                    ? "Thử tìm kiếm với từ khóa khác"
                    : "Thêm thuốc đầu tiên để bắt đầu quản lý"}
                </p>
                {!searchQuery && (
                  <Button onClick={handleAddClick}>
                    <HugeiconsIcon icon={Add01Icon} />
                    Thêm thuốc
                  </Button>
                )}
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredMedications.map((medication) => (
                  <MedicationCard
                    key={medication.id}
                    medication={medication}
                    onEdit={handleEditClick}
                    onDelete={handleDeleteClick}
                    onStatusUpdate={handleStatusUpdateClick}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "logs" && (
          <div className="max-w-3xl mx-auto">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-32 rounded-2xl" />
                ))}
              </div>
            ) : (
              <MedicationLogView logs={logs} />
            )}
          </div>
        )}
      </div>

      {/* Dialogs */}
      <MedicationForm
        open={formOpen}
        onOpenChange={setFormOpen}
        medication={editingMedication}
        onSubmit={handleFormSubmit}
      />

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={handleDeleteConfirm}
        loading={deleteLoading}
        medicationName={deletingMedication?.name}
      />

      <StatusUpdateDialog
        open={statusDialogOpen}
        onOpenChange={setStatusDialogOpen}
        onConfirm={handleStatusUpdateConfirm}
        loading={statusLoading}
        medicationName={updatingMedication?.name}
        currentStatus={updatingMedication?.status}
      />
    </div>
  )
}
