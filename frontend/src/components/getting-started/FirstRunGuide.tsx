"use client"

import { useState } from "react"
import { GETTING_STARTED_METADATA } from "@/lib/auth/getting-started"
import { createClient } from "@/lib/supabase/browser"
import type { AccountRole } from "@/lib/types/caregiver"
import { GuideDialog } from "./GuideDialog"

export function FirstRunGuide({ role, userId }: { role: AccountRole; userId: string }) {
  const storageKey = `eldercare:getting-started:${userId}`
  const [dismissed, setDismissed] = useState(() => {
    try {
      return localStorage.getItem(storageKey) === "dismissed"
    } catch {
      return false
    }
  })

  function dismiss() {
    setDismissed(true)
    //  Keep the guide closed on this device if the account update fails.
    try {
      localStorage.setItem(storageKey, "dismissed")
    } catch {}
    void createClient().auth.updateUser({
      data: { [GETTING_STARTED_METADATA]: "dismissed" },
    }).catch(() => {})
  }

  return <GuideDialog role={role} open={!dismissed} onClose={dismiss} />
}
