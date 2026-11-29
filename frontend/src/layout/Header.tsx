"use client"

import Link from "next/link"
import { SidebarTrigger } from "@/src/components/ui/sidebar"
import { useCommunity } from "@/lib/hooks/use-community"

export default function Header() {
  const account = useCommunity()
  return (
    <header className="flex items-center gap-3 border-b border-border bg-card px-4 py-2 md:hidden">
      <SidebarTrigger aria-label="Mở menu điều hướng" />
      <Link href={account.homeHref} className="rounded-md font-bold tracking-tight text-brand-ink">
        ElderCare AI
      </Link>
      {account.isAdmin && <span className="text-sm text-muted-foreground">Admin</span>}
    </header>
  )
}
