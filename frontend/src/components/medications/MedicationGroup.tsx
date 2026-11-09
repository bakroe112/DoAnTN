"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { LoadError, EmptyState } from "@/src/components/ui/resource-state"
import { getElderlyByGroup } from "@/lib/services/care-group"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { Skeleton } from "@/src/components/ui/skeleton"
import { MedicationWorkspace } from "./MedicationWorkspace"
import { NativeSelect } from "@/src/components/ui/native-select"

export function MedicationGroup({
  groupId,
  canManage,
  preferredElderlyId,
  onSelectElderly,
}: {
  groupId: string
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

  if (loading) return <Skeleton className="m-6 h-48" />
  if (error)
    return (
      <LoadError
        className="m-6"
        message="Không thể tải danh sách người cao tuổi."
        retry={() => setAttempt((v) => v + 1)}
      />
    )
  if (!profiles.length)
    return (
      <EmptyState
        className="p-6"
        description="Nhóm chưa có người cao tuổi để quản lý thuốc."
        action={
          <Link href="/elderly" className="text-sm text-primary underline">
            Xem hồ sơ người cao tuổi
          </Link>
        }
      />
    )

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 px-6 pt-4">
        <label htmlFor="medication-profile" className="text-sm font-medium">
          Người cao tuổi
        </label>
        <NativeSelect
          id="medication-profile"
          value={activeId}
          onChange={(e) => select(e.target.value)}
          className="w-auto max-w-full"
        >
          {profiles.map((profile) => (
            <option key={profile.id} value={profile.id}>
              {profile.full_name}
            </option>
          ))}
        </NativeSelect>
      </div>
      <MedicationWorkspace
        key={activeId}
        elderlyId={activeId}
        profiles={profiles}
        canManage={canManage}
        onSelect={select}
      />
    </>
  )
}
