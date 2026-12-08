import type { Metadata } from "next"
import MessagesPage from "@/src/components/messages/MessagesPage"

export const metadata: Metadata = {
  title: "Message",
  robots: { index: false, follow: false },
}

export default function Page() {
  return <MessagesPage />
}
