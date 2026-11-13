import type { Allergy, AllergyStatus, HealthCondition } from "./health"
import type { BillingUnit } from "./billing"
import type { Medication, MedicationPlan, TreatmentStatus } from "./medication"
import type {
  MedicationReportRow,
  PaymentReportRow,
  TodoReportRow,
} from "./dashboard"

export interface MedicationGroup {
  id: string
  name: string
  values: number[]
  logs: MedicationReportRow[]
}
export interface DrugSummary {
  id: string
  name: string
  statuses: TreatmentStatus[]
  taken: number
  lastTaken: string | null
  logs: MedicationReportRow[]
}
export interface ElderHealthSummary {
  id: string
  name: string
  allergyStatus: AllergyStatus
  allergies: Allergy[]
  allergyCount: number | null
  conditions: HealthCondition[]
  conditionCount: number | null
  activeDrugs: number
  takenDrugs: number
  takenCount: number
  drugs: DrugSummary[]
}
export type HealthMedication = Pick<
  Medication,
  "id" | "elderly_id" | "name" | "treatment_state"
>
export type HealthPlan = MedicationPlan & { id: string }
export interface ElderHealthData {
  profiles: {
    id: string
    elderly_id: string
    allergy_status: AllergyStatus
    allergies: Allergy[]
  }[]
  conditions: HealthCondition[]
  medications: HealthMedication[]
  plans: HealthPlan[]
  logs: MedicationReportRow[]
}
export interface PaymentGroup {
  id: string
  name: string
  count: number
  total: number
  work: Record<BillingUnit, number | null>
  payments: PaymentReportRow[]
}
export type TaskGroupId = "overdue" | "pending" | "completed"
export interface TaskGroup {
  id: TaskGroupId
  name: string
  highPriority: number
  tasks: TodoReportRow[]
}
