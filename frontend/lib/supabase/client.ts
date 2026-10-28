import { createClient } from '@supabase/supabase-js'

// Client singleton dùng cho các trường hợp không cần session (e.g. public queries)
export const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
);