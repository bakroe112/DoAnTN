// Shared Supabase client cho tất cả service files
// Mỗi service domain import từ đây thay vì tạo client riêng

import { createClient } from "@/lib/supabase/browser"

export type SupabaseClient = ReturnType<typeof createClient>

export function getServiceClient(): SupabaseClient {
  return createClient()
}
