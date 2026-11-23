import type { ElderlyProfile } from "./care-group"
import type { MedicationStatus } from "./medication"
import type { Todo } from "./todo"
import type { BillingUnit } from "./billing"
import type {
  ElderHealthSummary,
  MedicationGroup,
  PaymentGroup,
  TaskGroup,
} from "./dashboard-detail"

export interface ReportRange {
  from: string
  until: string
}
export type ReportGrouping = "day" | "week" | "month"
export interface DailyRow {
  date: string
  values: number[]
}
export interface ChartBucket {
  from: string
  until: string
  values: number[]
}
export interface DailyReport {
  recordCount: number
  daily: DailyRow[]
  totals: number[]
}
export interface MedicationReport extends DailyReport {
  groups: MedicationGroup[]
}
export interface PaymentReport extends DailyReport {
  groups: PaymentGroup[]
}
export interface TodoReport extends DailyReport {
  groups: TaskGroup[]
}
export type ElderReportRow = Pick<
  ElderlyProfile,
  "id" | "date_of_birth" | "gender"
> &
  Partial<Pick<ElderlyProfile, "full_name">>
export interface ElderlyReport {
  total: number
  averageAge: number | null
  incomplete: number
  genders: number[]
  ages: number[]
  people: ElderHealthSummary[]
  withAllergies: number
  withConditions: number
  withActiveDrugs: number
}
export interface MedicationReportRow {
  id: string
  occurred_at: string
  status: MedicationStatus
  medication_id?: string
  medication_name?: string
  elderly_id?: string
  elderly_name?: string
  dosage_snapshot?: string | null
  notes?: string | null
  actual_time?: string | null
  scheduled_time?: string | null
}
export interface PaymentReportRow {
  id: string
  paid_on: string
  care_delivery: number | string
  extra: number | string
  total: number | string
  caregiver_id?: string | null
  caregiver_name?: string
  billing_unit?: BillingUnit
  quantity?: number | string
  unit_rate?: number | string
  period_start?: string | null
  period_end?: string | null
  notes?: string
  created_at?: string
}
export type TodoReportRow = Pick<
  Todo,
  "id" | "scheduled_date" | "due_time" | "completed" | "completed_late"
> &
  Partial<Pick<Todo, "title" | "priority">>
export interface OverdueReport {
  overdueAllTime: number
}
export interface ReportResource<T> {
  data: T | null
  loading: boolean
  refreshing: boolean
  error: string | null
  refreshError: string | null
  refresh: () => void
}
export interface DashboardReports {
  elders: ReportResource<ElderlyReport>
  medication: ReportResource<MedicationReport>
  payments: ReportResource<PaymentReport>
  tasks: ReportResource<TodoReport>
  overdue: ReportResource<OverdueReport>
}
export const medicationLabels = [
  "Taken",
  "Skipped",
  "Missed",
  "Pending",
  "Tổng lượt",
]
export const paymentLabels = [
  "Số khoản",
  "Tiền chăm sóc",
  "Khoản thêm",
  "Tổng tiền",
]
export const taskLabels = [
  "Tổng công việc",
  "Đã hoàn thành",
  "Chưa hoàn thành",
  "Quá hạn trong khoảng",
]
export const genderLabels = ["Nam", "Nữ", "Chưa cập nhật"]
export const ageLabels = ["Dưới 60", "60–69", "70–79", "Từ 80", "Chưa rõ"]
