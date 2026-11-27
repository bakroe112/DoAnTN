import Link from "next/link"
import { SidebarTrigger } from "@/src/components/ui/sidebar"

export default function Header() {
  return (
    <header className="flex items-center gap-3 border-b border-border bg-card px-4 py-2 md:hidden">
      <SidebarTrigger aria-label="Mở menu điều hướng" />
      <Link href="/" className="rounded-md font-bold tracking-tight text-brand-ink">
        ElderCare AI
      </Link>
    </header>
  )
}
