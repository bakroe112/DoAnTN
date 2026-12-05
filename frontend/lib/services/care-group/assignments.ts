import { getServiceClient } from "../client"
import { getElderlyByGroup } from "./elderly"

export type ElderlyAssignment = {
  member_id: string
  elderly_id: string
}

export type AssignmentChange = ElderlyAssignment & { assigned: boolean }

export async function getGroupAssignments(groupId: string) {
  const client = getServiceClient()
  const [elders, assignments] = await Promise.all([
    getElderlyByGroup(groupId),
    client
      .from("elderly_caregiver_assignments")
      .select("member_id, elderly_id, elderly_profiles!inner(care_group_id)")
      .eq("elderly_profiles.care_group_id", groupId),
  ])
  if (assignments.error) throw assignments.error
  const links: ElderlyAssignment[] = assignments.data ?? []
  return { elders, links }
}

export async function deployElderlyAssignments(
  groupId: string,
  changes: AssignmentChange[]
) {
  const { error } = await getServiceClient().rpc("deploy_elderly_assignments", {
    p_group_id: groupId,
    p_changes: changes,
  })
  if (error) throw error
}
