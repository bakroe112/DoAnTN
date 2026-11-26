"use client"

import { useEffect, useState } from "react"
import {
  getInvitationByToken,
  acceptInvitation,
} from "@/lib/services/care-group"
import { invitationState } from "@/lib/auth/invitation-state"
import { errorMessage, UserFacingError } from "@/lib/utils/error-message"
import { useResource } from "./use-resource"
import { useCurrentUser } from "./use-current-user"

export function useInvitation(token: string) {
  const resource = useResource(
    token || null,
    getInvitationByToken,
    "Không thể tải lời mời"
  )
  const auth = useCurrentUser()
  const [accepting, setAccepting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [now, setNow] = useState(Date.now)

  useEffect(() => {
    if (!resource.data || resource.data.status !== "pending") return
    const remaining = Date.parse(resource.data.expires_at) - Date.now()
    if (remaining <= 0 && now >= Date.parse(resource.data.expires_at)) return
    const delay = Math.min(Math.max(remaining, 0), 2147483647)
    const timer = setTimeout(() => setNow(Date.now()), delay)
    return () => clearTimeout(timer)
  }, [resource.data, now])

  useEffect(() => {
    window.addEventListener("focus", resource.refresh)
    return () => window.removeEventListener("focus", resource.refresh)
  }, [resource.refresh])

  async function accept() {
    if (accepting) return
    setAccepting(true)
    setActionError(null)
    try {
      if (!(await acceptInvitation(token)))
        throw new UserFacingError("Lời mời chưa được chấp nhận")
      resource.refresh()
    } catch (reason) {
      setActionError(errorMessage(reason, "Không thể chấp nhận lời mời"))
      //  Recheck in case the owner revoked the invitation while this page was open.
      resource.refresh()
    } finally {
      setAccepting(false)
    }
  }

  const error = resource.error || auth.error
  const state:
    ReturnType<typeof invitationState> | "loading" | "error" | "not_found" =
    resource.loading || auth.loading
      ? "loading"
      : error
        ? "error"
        : !resource.data
          ? "not_found"
          : invitationState(resource.data, auth.user?.email, now)
  return {
    invitation: resource.data,
    state,
    error,
    actionError,
    accepting,
    accept,
    retry: () => {
      resource.refresh()
      auth.refresh()
    },
  }
}
