import type { ChatTurn } from "@/lib/chat"
import type { createClient } from "@/lib/supabase/server"
import { selectChatGroupMessages } from "./chat-group-messages"

export type ChatSupabase = Awaited<ReturnType<typeof createClient>>

const ELDER = "elderly_profiles!inner(full_name)"
const MEDICATION = `medications!inner(name,${ELDER})`
const ELDER_GROUP = "elderly_profiles.care_group_id"
const MEDICATION_GROUP = `medications.${ELDER_GROUP}`
const CARE_ROW_LIMIT = 40
const GROUP_MESSAGE_LIMIT = 100

type Elder = { full_name: string }
type ElderJoin = { elderly_profiles: Elder | Elder[] }
type Medication = ElderJoin & { name: string }
type MedicationJoin = { medications: Medication | Medication[] }

function relatedRow<T>(relation: T | T[]): T {
  if (!Array.isArray(relation)) return relation
  if (relation.length !== 1) throw new Error("Unexpected chat data relation")
  return relation[0]
}

function elderDetails<T extends ElderJoin>({
  elderly_profiles,
  ...details
}: T) {
  return { person: relatedRow(elderly_profiles).full_name, ...details }
}

function medicationDetails<T extends MedicationJoin>({
  medications,
  ...details
}: T) {
  const medication = relatedRow(medications)
  return {
    person: relatedRow(medication.elderly_profiles).full_name,
    medication: medication.name,
    ...details,
  }
}

export async function getChatGroupAccess(
  client: ChatSupabase,
  userId: string,
  groupId: string,
  signal: AbortSignal
) {
  const { data, error } = await client
    .from("care_group_members")
    .select("group_id,role,care_groups!inner(name)")
    .eq("group_id", groupId)
    .eq("user_id", userId)
    .eq("status", "active")
    .abortSignal(signal)
    .maybeSingle()
  if (error) throw error
  if (data?.group_id !== groupId) return null
  return {
    id: groupId,
    name: relatedRow(data.care_groups).name as string,
    role: data.role,
  }
}

export async function loadChatGroupContext(
  client: ChatSupabase,
  group: { id: string; name: string },
  question: string,
  history: ChatTurn[],
  signal: AbortSignal
) {
  const groupId = group.id
  const [elders, health, conditions, medications, plans, logs, messages] =
    await Promise.all([
      client
        .from("elderly_profiles")
        .select("full_name,date_of_birth,gender,daily_habits")
        .eq("care_group_id", groupId)
        .order("id")
        .limit(CARE_ROW_LIMIT)
        .abortSignal(signal),
      client
        .from("elderly_health_profiles")
        .select(
          `allergy_status,allergies,medical_history,surgical_history,diet,exercise,sleep,care_notes,${ELDER}`
        )
        .eq(ELDER_GROUP, groupId)
        .order("elderly_id")
        .limit(CARE_ROW_LIMIT)
        .abortSignal(signal),
      client
        .from("elderly_health_conditions")
        .select(`name,status,is_chronic,diagnosed_on,notes,${ELDER}`)
        .eq(ELDER_GROUP, groupId)
        .eq("archived", false)
        .order("id")
        .limit(CARE_ROW_LIMIT)
        .abortSignal(signal),
      client
        .from("medications")
        .select(
          `name,strength,indication,use_mode,treatment_state,dosage,instructions,${ELDER}`
        )
        .eq(ELDER_GROUP, groupId)
        .order("id")
        .limit(CARE_ROW_LIMIT)
        .abortSignal(signal),
      client
        .from("medication_plans")
        .select(
          `valid_from,state,name,strength,indication,use_mode,phases,${MEDICATION}`
        )
        .eq(MEDICATION_GROUP, groupId)
        .is("valid_until", null)
        .order("id")
        .limit(CARE_ROW_LIMIT)
        .abortSignal(signal),
      client
        .from("medication_logs")
        .select(
          `medication_name,occurred_at,scheduled_time,actual_time,status,dosage_snapshot,${MEDICATION}`
        )
        .eq(MEDICATION_GROUP, groupId)
        .order("occurred_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(CARE_ROW_LIMIT)
        .abortSignal(signal),
      client
        .from("care_group_messages")
        .select("content,created_at")
        .eq("group_id", groupId)
        .order("created_at", { ascending: false })
        .order("id", { ascending: false })
        .limit(GROUP_MESSAGE_LIMIT)
        .abortSignal(signal),
    ])

  for (const result of [
    elders,
    health,
    conditions,
    medications,
    plans,
    logs,
    messages,
  ]) {
    if (result.error) throw result.error
  }

  return {
    group,
    people: elders.data ?? [],
    health: (health.data ?? []).map(elderDetails),
    conditions: (conditions.data ?? []).map(elderDetails),
    medications: (medications.data ?? []).map(elderDetails),
    latestTreatmentPlans: (plans.data ?? []).map(medicationDetails),
    recentMedicationLogs: (logs.data ?? []).map(medicationDetails),
    groupMessages: selectChatGroupMessages(
      messages.data ?? [],
      question,
      history
    ),
  }
}

export type ChatGroupContext = Awaited<ReturnType<typeof loadChatGroupContext>>
