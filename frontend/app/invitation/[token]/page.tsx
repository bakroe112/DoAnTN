import InvitationContainerPage from "@/src/components/pages/Invitation/page"
import { Metadata } from "next"

export const metadata: Metadata = {
  title: "Loi moi",
  robots: { index: false, follow: false },
}

export default function Page() {
  return <InvitationContainerPage />
}
