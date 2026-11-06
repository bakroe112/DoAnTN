//  Mock medication data and service for Stage 1 implementation.
//  This will be replaced with actual Supabase integration later.

export type MedicationStatus = "PENDING" | "TAKEN" | "SKIPPED" | "MISSED"

export interface MedicationSchedule {
  id: string
  time: string // HH:mm format
  days: string[] // ["monday", "tuesday", ...]
}

export interface Medication {
  id: string
  name: string
  dosage: string
  instructions: string
  schedules: MedicationSchedule[]
  status: MedicationStatus
  createdAt: string
  updatedAt: string
}

export interface MedicationLog {
  id: string
  medicationId: string
  medicationName: string
  scheduledTime: string // ISO datetime
  actualTime?: string // ISO datetime when taken/skipped
  status: MedicationStatus
  notes?: string
}

//  Mock data - empty by default
const mockMedications: Medication[] = []

const mockLogs: MedicationLog[] = []

//  Mock service functions
export const medicationService = {
  //  Get all medications
  getAllMedications: async (): Promise<Medication[]> => {
    //  Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 300))
    return [...mockMedications]
  },

  //  Get medication by ID
  getMedicationById: async (id: string): Promise<Medication | null> => {
    await new Promise((resolve) => setTimeout(resolve, 200))
    return mockMedications.find((med) => med.id === id) || null
  },

  //  Create medication
  createMedication: async (
    medication: Omit<Medication, "id" | "createdAt" | "updatedAt">
  ): Promise<Medication> => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    const newMed: Medication = {
      ...medication,
      id: `med-${Date.now()}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    mockMedications.push(newMed)
    return newMed
  },

  //  Update medication
  updateMedication: async (
    id: string,
    updates: Partial<Omit<Medication, "id" | "createdAt">>
  ): Promise<Medication | null> => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    const index = mockMedications.findIndex((med) => med.id === id)
    if (index === -1) return null

    mockMedications[index] = {
      ...mockMedications[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    }
    return mockMedications[index]
  },

  //  Delete medication
  deleteMedication: async (id: string): Promise<boolean> => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    const index = mockMedications.findIndex((med) => med.id === id)
    if (index === -1) return false

    mockMedications.splice(index, 1)
    return true
  },

  //  Update medication status
  updateMedicationStatus: async (
    id: string,
    status: MedicationStatus
  ): Promise<Medication | null> => {
    return medicationService.updateMedication(id, { status })
  },

  //  Get all logs
  getAllLogs: async (): Promise<MedicationLog[]> => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    return [...mockLogs].sort(
      (a, b) =>
        new Date(b.scheduledTime).getTime() -
        new Date(a.scheduledTime).getTime()
    )
  },

  //  Get logs for specific medication
  getLogsByMedicationId: async (
    medicationId: string
  ): Promise<MedicationLog[]> => {
    await new Promise((resolve) => setTimeout(resolve, 200))
    return mockLogs
      .filter((log) => log.medicationId === medicationId)
      .sort(
        (a, b) =>
          new Date(b.scheduledTime).getTime() -
          new Date(a.scheduledTime).getTime()
      )
  },

  //  Create log entry
  createLog: async (log: Omit<MedicationLog, "id">): Promise<MedicationLog> => {
    await new Promise((resolve) => setTimeout(resolve, 300))
    const newLog: MedicationLog = {
      ...log,
      id: `log-${Date.now()}`,
    }
    mockLogs.push(newLog)
    return newLog
  },
}
