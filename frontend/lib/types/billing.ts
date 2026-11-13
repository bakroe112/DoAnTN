export const billingUnits = {
  hour: "Theo giờ",
  day: "Theo ngày",
  month: "Theo tháng",
} as const
export type BillingUnit = keyof typeof billingUnits

export interface PaymentReceipt {
  payment_id: string
  storage_path: string
  file_name: string
  mime_type: string
  file_size: number
  content_hash: string
  uploaded_by: string | null
  created_at: string
}

export interface CaregiverPayment {
  id: string
  group_id: string
  caregiver_id: string | null
  caregiver_name: string
  paid_on: string
  billing_unit: BillingUnit
  quantity: number
  unit_rate: number
  period_start: string | null
  period_end: string | null
  care_delivery: number
  extra: number
  total: number
  notes: string
  created_by: string | null
  created_at: string
  receipt?: PaymentReceipt | null
}

export interface PaymentDraft {
  caregiver_id: string
  paid_on: string
  billing_unit: BillingUnit
  quantity: string
  unit_rate: string
  period_start: string
  period_end: string
  payroll_month: string
  extra: string
  notes: string
}

export interface PaymentSummary {
  payment_count: number
  care_delivery: number
  extra: number
  total: number
}

export interface BillingFilter {
  month: string
  workMonth: string
  caregiverId: string
  page: number
}

export interface BillingHistory {
  payments: CaregiverPayment[]
  summary: PaymentSummary
}
