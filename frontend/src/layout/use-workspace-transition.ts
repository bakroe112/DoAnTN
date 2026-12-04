"use client"

import { useEffect, useLayoutEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { ADMIN_NAVIGATION, navigationDirection, USER_NAVIGATION } from "./navigation"

const SNAPSHOT_TIMEOUT = 400
const REDUCED_MOTION = "(prefers-reduced-motion: reduce)"

type WorkspaceTransition = {
  href: string
  play: () => void
  cancel: () => void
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
    if (pathname === previousPath) return

    const transition = pending.current
    if (transition?.href === pathname) {
      //  The incoming page can show its loading state during the slide.
      lastReadyPath.current = pathname
      transition.play()
      return
    }
    if (loading) return

    lastReadyPath.current = pathname
    transition?.cancel()
    if (window.matchMedia(REDUCED_MOTION).matches) return

    const offset = navigationDirection(previousPath, pathname, navigation) === "backward" ? -32 : 32
    const animation = page.animate(
      [{ transform: `translateY(${offset}px)`, opacity: 0.65 }, { transform: "translateY(0)", opacity: 1 }],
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
    const height = Math.min(bounds.bottom, window.innerHeight) - bounds.top
    if (height <= 0) return false

    root.dataset.workspaceTransition = navigationDirection(pathname, href, navigation)
    root.style.setProperty("--workspace-slide-distance", `${height}px`)
    root.style.setProperty(
      "--workspace-slide-inset",
      `${bounds.top}px ${Math.max(0, window.innerWidth - bounds.right)}px ${Math.max(0, window.innerHeight - bounds.bottom)}px ${bounds.left}px`
    )

    function resetStyles() {
      delete root.dataset.workspaceTransition
      delete root.dataset.workspaceSliding
      root.style.removeProperty("--workspace-slide-distance")
      root.style.removeProperty("--workspace-slide-inset")
    }

    let view: ViewTransition
    try {
      //  Resume painting immediately while the route and access check load.
      view = document.startViewTransition(() => {
        if (navigationId.current === id) router.push(href)
      })
    } catch {
      resetStyles()
      return false
    }

    const timeout = window.setTimeout(() => request.cancel(), SNAPSHOT_TIMEOUT)
    const request: WorkspaceTransition = {
      href,
      play() {
        window.clearTimeout(timeout)
        root.dataset.workspaceSliding = ""
      },
      cancel() {
        view.skipTransition()
        cleanup()
      },
    }
    pending.current = request

    function cleanup() {
      window.clearTimeout(timeout)
      if (pending.current !== request) return
      pending.current = null
      resetStyles()
    }

    void view.ready.catch(cleanup)
    void view.finished.then(cleanup, cleanup)
    return true
  }

  return { pageRef, transitionTo }
}
