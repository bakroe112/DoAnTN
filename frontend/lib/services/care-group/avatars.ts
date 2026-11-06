import type { SupabaseClient } from "../client"
import { validateAvatar } from "@/lib/utils/profile-avatar"

const BUCKET = "profile-avatars"

export async function uploadProfileAvatar(
  supabase: SupabaseClient,
  userId: string,
  file: File
) {
  validateAvatar(file)
  const extension = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
  }[file.type]
  const path = `${userId}/${crypto.randomUUID()}.${extension}`
  const storage = supabase.storage.from(BUCKET)
  const { error } = await storage.upload(path, file, {
    contentType: file.type,
    cacheControl: "31536000",
    upsert: false,
  })
  if (error) throw error
  return { path, url: storage.getPublicUrl(path).data.publicUrl }
}

export async function removeProfileAvatar(
  supabase: SupabaseClient,
  userId: string,
  url: string
) {
  const storage = supabase.storage.from(BUCKET)
  const prefix = storage.getPublicUrl(`${userId}/`).data.publicUrl
  if (!url.startsWith(prefix)) return
  const filename = url.slice(prefix.length)
  if (!/^[\da-f-]+\.(jpg|png|webp)$/.test(filename)) return
  //  Cleanup must not turn a successfully saved profile into a failed save.
  try {
    await storage.remove([`${userId}/${filename}`])
  } catch {
    //  The saved profile remains usable if storage cleanup is unavailable.
  }
}
