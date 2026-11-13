import type { Metadata } from "next"
import BillingPage from "@/src/components/billing/BillingPage"

export const metadata: Metadata = {
  title: "Billing and Payroll - ElderCare AI",
  robots: { index: false, follow: false },
}

export default function Page() {
  return <BillingPage />
}
