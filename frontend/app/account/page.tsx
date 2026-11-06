import type { Metadata } from "next"
import AccountContainerPage from "@/src/components/pages/Account/page"

export const metadata: Metadata = {
  title: "Tài khoản - ElderCare AI",
  robots: { index: false, follow: false },
}

export default function Page() {
  return <AccountContainerPage />
}
