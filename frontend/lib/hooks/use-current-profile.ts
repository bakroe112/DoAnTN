"use client"

import { UserFacingError } from "@/lib/utils/error-message"
import { useCallback, useEffect } from "react"
import type { Profile } from "@/lib/types/care-group"
import { getMyProfile } from "@/lib/services/care-group"
import { useCurrentUser } from "./use-current-user"
import { useResource } from "./use-resource"

async function loadProfile(userId: string) {
  const profile = await getMyProfile()
  if (profile && profile.id !== userId) {
    throw new UserFacingError("Tài khoản đã thay đổi. Vui lòng thử lại.")
  }
  return profile
}

export const PROFILE_UPDATED_EVENT = "profile-updated"

export function useCurrentProfile() {
  const auth = useCurrentUser()
  const resource = useResource(
    auth.user?.id ?? null,
    loadProfile,
    "Không thể tải thông tin tài khoản"
  )
  const { refresh: refreshUser } = auth
  const { refresh: refreshProfile } = resource
  const { replace } = resource
  const userId = auth.user?.id
  useEffect(() => {
    function onProfileUpdated(event: Event) {
      const profile = (event as CustomEvent<Profile>).detail
      if (profile?.id === userId) replace(profile)
      else if (!profile) refreshProfile()
    }
    window.addEventListener(PROFILE_UPDATED_EVENT, onProfileUpdated)
    return () =>
      window.removeEventListener(PROFILE_UPDATED_EVENT, onProfileUpdated)
  }, [userId, replace, refreshProfile])
  const refresh = useCallback(() => {
    refreshUser()
    refreshProfile()
  }, [refreshUser, refreshProfile])

  const metadata = auth.user?.user_metadata
  const metadataName =
    typeof metadata?.full_name === "string" ? metadata.full_name.trim() : ""
  const metadataAvatar =
    typeof metadata?.avatar_url === "string" ? metadata.avatar_url : ""

  return {
    user: auth.user,
    profile: resource.data,
    displayName:
      resource.data?.full_name?.trim() ||
      metadataName ||
      auth.user?.email?.split("@")[0] ||
      "Người dùng",
    avatarUrl: resource.data?.avatar_url || metadataAvatar,
    loading: auth.loading || resource.loading,
    error: auth.error ?? resource.error,
    refresh,
    refreshProfile,
  }
}
