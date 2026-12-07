"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { useCallback, useLayoutEffect, useRef } from "react"
import { ArrowDown01Icon, Menu01Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useCommunity } from "@/lib/hooks/use-community"
import { Button } from "@/src/components/ui/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/src/components/ui/sheet"
import { Sidebar, SidebarContent, SidebarHeader, useSidebar } from "@/src/components/ui/sidebar"
import { SidebarActions } from "./SidebarActions"
import {
  activeNavigationHref,
  ADMIN_NAVIGATION,
  USER_NAVIGATION,
  WORKSPACE_NAVIGATION_ID,
} from "./navigation"

export default function AppSidebar({
  transitionTo,
}: {
  transitionTo: (href: string) => boolean
}) {
  const pathname = usePathname()
  const { isAdmin } = useCommunity()
  const navigation = isAdmin ? ADMIN_NAVIGATION : USER_NAVIGATION
  const currentHref = activeNavigationHref(pathname, navigation)
  const { isMobile, open, openMobile, setOpenMobile, toggleSidebar } = useSidebar()
  const menuRef = useRef<HTMLElement>(null)
  const marker = useRef<HTMLSpanElement>(null)
  const previousMarker = useRef<number>(null)

  const updateMenuOffsets = useCallback(() => {
    const menu = menuRef.current
    if (!menu) return

    const activeLink = menu.querySelector("[aria-current]")
    const activeRow = activeLink?.closest("details:not([open])")?.querySelector("summary") ?? activeLink
    const rows = Array.from(menu.querySelectorAll<HTMLElement>(".workspace-menu-link")).filter(
      (row) => row.matches("summary") || !row.closest("details:not([open])")
    )
    const activeIndex = rows.findIndex((row) => row === activeRow)

    rows.forEach((row, index) => {
      const distance = Math.abs(index - activeIndex)
      const offset = activeIndex >= 0 && distance > 0 ? `${Math.max(2, 10 / distance)}px` : ""
      row.style.setProperty("--workspace-menu-offset", offset)
    })
  }, [])

  const attachMenu = useCallback(
    (menu: HTMLElement | null) => {
      menuRef.current = menu
      updateMenuOffsets()
    },
    [updateMenuOffsets]
  )

  useLayoutEffect(updateMenuOffsets, [currentHref, navigation, updateMenuOffsets])

  useLayoutEffect(() => {
    const from = previousMarker.current
    previousMarker.current = null
    const element = marker.current
    if (from === null || !element || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return

    const distance = from - element.getBoundingClientRect().top
    const animation = element.animate(
      [{ translate: `0 ${distance}px` }, { translate: "0 0" }],
      { duration: 500, easing: "cubic-bezier(0.25, 0.1, 0.25, 1)" }
    )
    return () => animation.cancel()
  }, [currentHref])

  function renderLink(item: { href: string; label: string }, nested = false) {
    const current = pathname === item.href ? "page" : "location"
    const isCurrent = currentHref === item.href
    return (
      <li key={item.href}>
        <Link
          href={item.href}
          onNavigate={(event) => {
            if (!isMobile && !isCurrent) {
              previousMarker.current = marker.current?.getBoundingClientRect().top ?? null
            }
            setOpenMobile(false)
            if (transitionTo(item.href)) event.preventDefault()
          }}
          aria-current={isCurrent ? current : undefined}
          className={nested ? "workspace-menu-link workspace-menu-sublink" : "workspace-menu-link"}
        >
          {isCurrent && <span ref={marker} aria-hidden="true" className="workspace-menu-marker" />}
          <span>{item.label}</span>
        </Link>
      </li>
    )
  }

  const menu = (
    <SidebarContent className="group-data-[collapsible=icon]:hidden">
      <nav ref={attachMenu} id={WORKSPACE_NAVIGATION_ID} aria-label="Điều hướng ElderCare AI">
        <ul className="workspace-menu-list">
          {navigation.map((item) => {
            if ("href" in item) return renderLink(item)
            const activeHref = item.items.find(({ href }) => href === currentHref)?.href
            return (
              <li key={item.label}>
                <details
                  key={activeHref ? "active" : "inactive"}
                  open={Boolean(activeHref)}
                  onToggle={updateMenuOffsets}
                  className="group/nav"
                >
                  <summary className="workspace-menu-link workspace-menu-group">
                    <span>{item.label}</span>
                    <HugeiconsIcon
                      icon={ArrowDown01Icon}
                      aria-hidden="true"
                      className="size-4 shrink-0 transition-transform duration-160 group-open/nav:rotate-180"
                    />
                  </summary>
                  <ul>{item.items.map((child) => renderLink(child, true))}</ul>
                </details>
              </li>
            )
          })}
        </ul>
      </nav>
    </SidebarContent>
  )

  const toggleBase = "group/menu-toggle size-10 border-0 !bg-transparent"
  const toggleClass = `${toggleBase} text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus-visible:outline-sidebar-ring`
  const toggleIconClass = "size-6 rotate-90 transition-transform duration-200 group-aria-expanded/menu-toggle:rotate-0 motion-reduce:transition-none"
  if (isMobile) {
    const triggerPosition =
      ["/elderly", "/medications", "/chat", "/messages"].includes(pathname) ||
      pathname.startsWith("/messages/")
        ? "absolute top-2 left-4"
        : "fixed bottom-4 left-4"
    return (
      <Sheet open={openMobile} onOpenChange={setOpenMobile}>
        <SheetTrigger
          render={<Button variant="ghost" className={`${triggerPosition} ${toggleBase} z-40 rounded-full bg-card`} />}
          aria-label="Mở menu điều hướng"
        >
          <HugeiconsIcon icon={Menu01Icon} aria-hidden="true" className={toggleIconClass} />
        </SheetTrigger>
        <SheetContent
          side="left"
          showCloseButton={false}
          overlayClassName="bg-black/25 supports-backdrop-filter:backdrop-blur-none"
          className="workspace-menu-panel max-w-[calc(100%-2rem)] border-sidebar-border bg-sidebar/72 p-0 text-sidebar-foreground data-[side=left]:w-52"
        >
          <SheetHeader className="sr-only">
            <SheetTitle>Menu điều hướng</SheetTitle>
            <SheetDescription>Chọn mục cần mở trong ElderCare AI.</SheetDescription>
          </SheetHeader>
          <SidebarHeader className="px-3 py-2">
            <SheetClose render={<Button variant="ghost" className={toggleClass} aria-label="Đóng menu điều hướng" />}>
              <HugeiconsIcon icon={Menu01Icon} aria-hidden="true" className="size-6" />
            </SheetClose>
          </SidebarHeader>
          {menu}
          <SidebarActions onNavigate={() => setOpenMobile(false)} />
        </SheetContent>
      </Sheet>
    )
  }

  return (
    <Sidebar
      collapsible="icon"
      className="workspace-menu-panel border-sidebar-border bg-sidebar-glass [&>[data-slot=sidebar-inner]]:bg-transparent"
    >
      <div className="flex min-h-0 flex-1 flex-col">
        <SidebarHeader className="px-3 py-2">
          <Button
            variant="ghost"
            className={toggleClass}
            aria-label={open ? "Thu gọn menu điều hướng" : "Mở rộng menu điều hướng"}
            aria-expanded={open}
            aria-controls={WORKSPACE_NAVIGATION_ID}
            onClick={toggleSidebar}
          >
            <HugeiconsIcon icon={Menu01Icon} aria-hidden="true" className={toggleIconClass} />
          </Button>
        </SidebarHeader>
        {menu}
        <SidebarActions />
      </div>
    </Sidebar>
  )
}
