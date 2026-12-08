import CareGroupContainerPage from "@/src/components/pages/CareGroup/page"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Nhom cham soc",
  robots: { index: false, follow: false },
}

export default function Page() {
  return <CareGroupContainerPage />
}
