"use client"

import { useEffect } from "react"
import { createClient } from "@/lib/supabase/browser"
import { useResource } from "./use-resource"

async function loadUser() {
  const { data, error } = await createClient().auth.getUser()
  if (error && error.name !== "AuthSessionMissingError") throw error
  return data.user
}

export function useCurrentUser() {
  const resource = useResource("user", loadUser, "Không thể kiểm tra tài khoản")
  const { replace } = resource
  useEffect(() => {
    const { data } = createClient().auth.onAuthStateChange((event, session) => {
      //  Refocusing can repeat SIGNED_IN. Update in place without another request.
      if (event !== "INITIAL_SESSION") replace(session?.user ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [replace])
  return { ...resource, user: resource.data }
}
