import type { Metadata } from "next"
import MessagesPage from "@/src/components/messages/MessagesPage"

export const metadata: Metadata = {
  title: "Message - ElderCare AI",
  robots: { index: false, follow: false },
}

export default function Page() {
  return <MessagesPage />
}
