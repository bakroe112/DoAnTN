"use client"

import Link from "next/link"
import type { RefObject } from "react"
import { Menu01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "@/src/components/ui/button"
import { useSidebar } from "@/src/components/ui/sidebar"
import { useCommunity } from "@/lib/hooks/use-community"
import { NavUser } from "./NavUser"
import { WORKSPACE_NAVIGATION_ID } from "./navigation"

export default function Header({
  mobileMenuTrigger,
}: {
  mobileMenuTrigger: RefObject<HTMLButtonElement | null>
}) {
  const account = useCommunity()
  const { openMobile, setOpenMobile } = useSidebar()
  return (
    <header className="flex min-h-14 items-center gap-2 border-b bg-card px-3 py-1.5 sm:px-6">
      <Button
        ref={mobileMenuTrigger}
        variant="ghost"
        className="size-10 md:hidden"
        aria-label="Mở menu điều hướng"
        aria-haspopup="dialog"
        aria-expanded={openMobile}
        aria-controls={openMobile ? `${WORKSPACE_NAVIGATION_ID}-dialog` : undefined}
        onClick={() => setOpenMobile(true)}
      >
        <HugeiconsIcon icon={Menu01Icon} aria-hidden="true" className="size-6" />
      </Button>
      <Link href={account.homeHref} className="rounded-md font-bold tracking-tight text-brand-ink">
        ElderCare AI
      </Link>
      {account.isAdmin && <span className="text-sm text-muted-foreground">Admin</span>}
      <div className="ms-auto">
        <NavUser />
      </div>
    </header>
  )
}
