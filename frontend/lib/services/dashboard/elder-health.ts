import type { ElderReportRow } from "../../types/dashboard"
import type {
  ElderHealthData,
  HealthMedication,
  HealthPlan,
} from "../../types/dashboard-detail"
import type { HealthCondition } from "../../types/health"
import { summarizeElders } from "../../dashboard/elders"
import { getServiceClient } from "../client"
import { getReportAccess } from "./access"
import { readReportPages, REPORT_PAGE_SIZE } from "./pagination"
import {
  flattenMedicationRow,
  reportLogColumns,
  type JoinedMedicationRow,
} from "./medication-rows"

export async function getElderReport(key: string) {
  const [userId, groupId, , today] = JSON.parse(key) as [
    string,
    string,
    null,
    string,
  ]
  const accessKey = JSON.stringify([userId, groupId])
  await getReportAccess(accessKey)
  const client = getServiceClient()
  function read<T extends { id: string }>(
    table: string,
    columns: string,
    scope: string,
    idColumn = "id"
  ) {
    return readReportPages<T>((after) => {
      let query = client
        .from(table)
        .select(columns)
        .eq(scope, groupId)
        .order(idColumn)
        .limit(REPORT_PAGE_SIZE)
      if (after) query = query.gt(idColumn, after)
      return query.returns<T[]>()
    })
  }
  const results = await Promise.allSettled([
    read<ElderReportRow>(
      "elderly_profiles",
      "id,full_name,date_of_birth,gender",
      "care_group_id"
    ),
    read<ElderHealthData["profiles"][number]>(
      "elderly_health_profiles",
      "id:elderly_id,elderly_id,allergy_status,allergies,elderly_profiles!inner(care_group_id)",
      "elderly_profiles.care_group_id",
      "elderly_id"
    ),
    read<HealthCondition>(
      "elderly_health_conditions",
      "id,elderly_id,name,is_chronic,status,diagnosed_on,notes,archived,elderly_profiles!inner(care_group_id)",
      "elderly_profiles.care_group_id"
    ),
    read<HealthMedication>(
      "medications",
      "id,elderly_id,name,treatment_state,elderly_profiles!inner(care_group_id)",
      "elderly_profiles.care_group_id"
    ),
    read<HealthPlan>(
      "medication_plans",
      "id,medication_id,valid_from,valid_until,phases,state,name,strength,indication,use_mode,medications!inner(elderly_profiles!inner(care_group_id))",
      "medications.elderly_profiles.care_group_id"
    ),
    readReportPages<JoinedMedicationRow>((after) => {
      let query = client
        .from("medication_logs")
        .select(reportLogColumns)
        .eq("medications.elderly_profiles.care_group_id", groupId)
        .eq("status", "TAKEN")
        .order("id")
        .limit(REPORT_PAGE_SIZE)
      if (after) query = query.gt("id", after)
      return query.returns<JoinedMedicationRow[]>()
    }),
  ] as const)
  await getReportAccess(accessKey)
  const [people, profiles, conditions, medications, plans, logs] = results.map(
    (result) => {
      if (result.status === "rejected") throw result.reason
      return result.value
    }
  ) as [
    ElderReportRow[],
    ElderHealthData["profiles"],
    HealthCondition[],
    HealthMedication[],
    HealthPlan[],
    JoinedMedicationRow[],
  ]
  return summarizeElders(people, today, {
    profiles,
    conditions,
    medications,
    plans,
    logs: logs.map(flattenMedicationRow),
  })
}
