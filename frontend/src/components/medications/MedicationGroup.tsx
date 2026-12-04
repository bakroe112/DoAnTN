"use client"

import Link from "next/link"
import { useEffect, useState, type ReactNode } from "react"
import { Card } from "@/src/components/ui/card"
import { LoadError, EmptyState } from "@/src/components/ui/resource-state"
import { getElderlyByGroup } from "@/lib/services/care-group"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { Skeleton } from "@/src/components/ui/skeleton"
import { MedicationWorkspace } from "./MedicationWorkspace"
import { NativeSelect } from "@/src/components/ui/native-select"

export function MedicationGroup({
  groupId,
  groupSelector,
  canManage,
  preferredElderlyId,
  onSelectElderly,
}: {
  groupId: string
  groupSelector: ReactNode
  canManage: boolean
  preferredElderlyId?: string | null
  onSelectElderly?: (id: string) => void
}) {
  const [profiles, setProfiles] = useState<ElderlyProfile[]>([])
  const [selectedId, setSelectedId] = useState("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const activeId = profiles.some((p) => p.id === preferredElderlyId)
    ? preferredElderlyId!
    : selectedId
  const select = (id: string) => {
    setSelectedId(id)
    onSelectElderly?.(id)
  }

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      setError(false)
      try {
        const data = await getElderlyByGroup(groupId)
        if (active) {
          setProfiles(data)
          setSelectedId((id) =>
            data.some((p) => p.id === id) ? id : (data[0]?.id ?? "")
          )
        }
      } catch {
        if (active) setError(true)
      } finally {
        if (active) setLoading(false)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [groupId, attempt])

  return (
    <>
      <Card className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-[repeat(2,minmax(0,18rem))]">
        {groupSelector}
        {!loading && !error && profiles.length > 0 && (
          <div className="grid min-w-0 gap-2">
            <label htmlFor="medication-profile" className="text-sm font-medium">
              Người cao tuổi
            </label>
            <NativeSelect
              id="medication-profile"
              value={activeId}
              onChange={(event) => select(event.target.value)}
            >
              {profiles.map((profile) => (
                <option key={profile.id} value={profile.id}>
                  {profile.full_name}
                </option>
              ))}
            </NativeSelect>
          </div>
        )}
      </Card>
      {loading ? (
        <Skeleton className="h-48" />
      ) : error ? (
        <LoadError
          message="Không thể tải danh sách người cao tuổi."
          retry={() => setAttempt((value) => value + 1)}
        />
      ) : !profiles.length ? (
        <EmptyState
          className="p-6"
          description="Nhóm chưa có người cao tuổi để quản lý thuốc."
          action={
            <Link href="/elderly" className="text-sm text-brand-ink underline">
              Xem hồ sơ người cao tuổi
            </Link>
          }
        />
      ) : (
        <MedicationWorkspace
          key={activeId}
          elderlyId={activeId}
          profiles={profiles}
          canManage={canManage}
          onSelect={select}
        />
      )}
    </>
  )
}
