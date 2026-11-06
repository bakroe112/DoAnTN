import Link from "next/link"
import { SidebarTrigger } from "@/src/components/ui/sidebar"

export default function Header() {
  return (
    <header className="flex items-center gap-3 border-b border-border px-4 py-3 md:hidden">
      <SidebarTrigger aria-label="Mở menu điều hướng" />
      <Link href="/" className="font-semibold text-primary">
        ElderCare AI
      </Link>
    </header>
  )
}
