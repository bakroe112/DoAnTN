"use client"

import { useEffect, useLayoutEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { ADMIN_NAVIGATION, navigationDirection, USER_NAVIGATION } from "./navigation"

const SNAPSHOT_TIMEOUT = 400
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"

type WorkspaceTransition = {
  href: string
  commit: (page: HTMLDivElement) => void
  cancel: () => void
}

function markTransitionTitle(page: HTMLDivElement) {
  const title = page.querySelector("h1:not(.sr-only)")
  if (!title?.getClientRects().length) return

  title.setAttribute("data-workspace-morph-title", "")
  return title
}

export function useWorkspaceTransition(pathname: string, loading: boolean, isAdmin: boolean) {
  const router = useRouter()
  const pageRef = useRef<HTMLDivElement>(null)
  const lastReadyPath = useRef(pathname)
  const pending = useRef<WorkspaceTransition>(null)
  const navigationId = useRef(0)
  const navigation = isAdmin ? ADMIN_NAVIGATION : USER_NAVIGATION

  useLayoutEffect(() => {
    const page = pageRef.current
    if (!page) {
      pending.current?.cancel()
      return
    }

    const previousPath = lastReadyPath.current
    if (pathname === previousPath || loading) return

    lastReadyPath.current = pathname
    const transition = pending.current
    if (transition?.href === pathname) {
      transition.commit(page)
      return
    }

    transition?.cancel()
    if (window.matchMedia(REDUCED_MOTION).matches) return

    const offset = navigationDirection(previousPath, pathname, navigation) === "backward" ? -12 : 12
    const animation = page.animate(
      [{ transform: `translateY(${offset}px)`, opacity: 0.7 }, { transform: "translateY(0)", opacity: 1 }],
      { duration: 240, easing: "ease-out" }
    )
    return () => animation.cancel()
  }, [loading, navigation, pathname])

  useEffect(() => {
    const cancel = () => pending.current?.cancel()
    const motion = window.matchMedia(REDUCED_MOTION)
    window.addEventListener("pointerdown", cancel, true)
    window.addEventListener("resize", cancel)
    window.addEventListener("scroll", cancel, { passive: true })
    motion.addEventListener("change", cancel)
    return () => {
      navigationId.current += 1
      cancel()
      window.removeEventListener("pointerdown", cancel, true)
      window.removeEventListener("resize", cancel)
      window.removeEventListener("scroll", cancel)
      motion.removeEventListener("change", cancel)
    }
  }, [])

  function transitionTo(href: string) {
    const id = ++navigationId.current
    pending.current?.cancel()

    const page = pageRef.current
    if (
      href === pathname ||
      loading ||
      !page ||
      window.scrollY !== 0 ||
      window.matchMedia(REDUCED_MOTION).matches ||
      typeof document.startViewTransition !== "function"
    ) {
      return false
    }

    const root = document.documentElement
    const bounds = page.getBoundingClientRect()
    if (Math.min(bounds.bottom, window.innerHeight) <= bounds.top) return false

    const oldTitle = markTransitionTitle(page)
    let newTitle: Element | undefined
    let releaseSnapshot!: () => void
    const pageCommitted = new Promise<void>((resolve) => {
      releaseSnapshot = resolve
    })

    root.dataset.workspaceTransition = navigationDirection(pathname, href, navigation)
    root.style.setProperty(
      "--workspace-morph-inset",
      `${Math.max(0, bounds.top)}px ${Math.max(0, window.innerWidth - bounds.right)}px 0px ${Math.max(0, bounds.left)}px`
    )

    function resetStyles() {
      oldTitle?.removeAttribute("data-workspace-morph-title")
      newTitle?.removeAttribute("data-workspace-morph-title")
      delete root.dataset.workspaceTransition
      root.style.removeProperty("--workspace-morph-inset")
    }

    let view: ViewTransition
    try {
      view = document.startViewTransition(() => {
        if (navigationId.current !== id) return
        router.push(href)
        return pageCommitted
      })
    } catch {
      resetStyles()
      return false
    }

    const timeout = window.setTimeout(() => request.cancel(), SNAPSHOT_TIMEOUT)
    const request: WorkspaceTransition = {
      href,
      commit(page) {
        window.clearTimeout(timeout)
        newTitle = markTransitionTitle(page)
        releaseSnapshot()
      },
      cancel() {
        view.skipTransition()
        cleanup()
      },
    }
    pending.current = request

    function cleanup() {
      window.clearTimeout(timeout)
      releaseSnapshot()
      if (pending.current !== request) return
      pending.current = null
      resetStyles()
    }

    void view.ready.catch(cleanup)
    void view.updateCallbackDone.catch(cleanup)
    void view.finished.then(cleanup, cleanup)
    return true
  }

  return { pageRef, transitionTo }
}
