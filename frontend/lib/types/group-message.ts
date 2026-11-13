export interface GroupMessage {
  id: string
  group_id: string
  sender_id: string | null
  content: string
  created_at: string
  sender_name: string
  file_path?: string | null
  file_name?: string | null
  file_type?: string | null
  file_size?: number | null
}
