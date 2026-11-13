import type { ElderlyReport, ElderReportRow } from "../types/dashboard.ts"
import { reportDate, validDate } from "./dates.ts"
import { uniqueRows } from "./series.ts"
import type { ElderHealthData } from "../types/dashboard-detail.ts"
import { summarizeElderHealth } from "./elder-health.ts"

export function elderAge(
  birthday: string | null,
  today: string
): number | null {
  if (!birthday || !validDate(birthday) || birthday > today) return null
  return (
    Number(today.slice(0, 4)) -
    Number(birthday.slice(0, 4)) -
    Number(today.slice(5) < birthday.slice(5))
  )
}
export function summarizeElders(
  rows: ElderReportRow[],
  today = reportDate(),
  health: ElderHealthData = {
    profiles: [],
    conditions: [],
    medications: [],
    plans: [],
    logs: [],
  },
  now = new Date()
): ElderlyReport {
  const profiles = uniqueRows(rows)
  const people = summarizeElderHealth(profiles, health, now)
  const result: ElderlyReport = {
    total: profiles.length,
    averageAge: null,
    incomplete: 0,
    genders: [0, 0, 0],
    ages: [0, 0, 0, 0, 0],
    people,
    withAllergies: people.filter((person) => (person.allergyCount ?? 0) > 0)
      .length,
    withConditions: people.filter((person) => (person.conditionCount ?? 0) > 0)
      .length,
    withActiveDrugs: people.filter((person) => person.activeDrugs > 0).length,
  }
  const knownAges: number[] = []
  for (const profile of profiles) {
    const age = elderAge(profile.date_of_birth, today)
    const gender = ["male", "female"].indexOf(profile.gender)
    result.genders[gender === -1 ? 2 : gender]++
    result.ages[
      age === null ? 4 : age < 60 ? 0 : age < 70 ? 1 : age < 80 ? 2 : 3
    ]++
    if (age === null || gender === -1) result.incomplete++
    if (age !== null) knownAges.push(age)
  }
  if (knownAges.length)
    result.averageAge =
      Math.round(
        (knownAges.reduce((sum, age) => sum + age, 0) / knownAges.length) * 10
      ) / 10
  return result
}
