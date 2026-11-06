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
  const { refresh } = resource
  useEffect(() => {
    const { data } = createClient().auth.onAuthStateChange((event) => {
      if (event !== "INITIAL_SESSION") refresh()
    })
    return () => data.subscription.unsubscribe()
  }, [refresh])
  return { ...resource, user: resource.data }
}
