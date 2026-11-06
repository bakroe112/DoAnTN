"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { getElderlyByGroup } from "@/lib/services/care-group"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { Button } from "@/src/components/ui/button"
import { Skeleton } from "@/src/components/ui/skeleton"
import { MedicationWorkspace } from "./MedicationWorkspace"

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
      <div role="alert" className="p-6 text-destructive">
        Không thể tải danh sách người cao tuổi.{" "}
        <Button variant="outline" onClick={() => setAttempt((v) => v + 1)}>
          Thử lại
        </Button>
      </div>
    )
  if (!profiles.length)
    return (
      <div className="space-y-3 p-6">
        <p className="text-sm text-muted-foreground">
          Nhóm chưa có người cao tuổi để quản lý thuốc.
        </p>
        <Link href="/elderly" className="text-sm text-primary underline">
          Xem hồ sơ người cao tuổi
        </Link>
      </div>
    )

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 px-6 pt-4">
        <label htmlFor="medication-profile" className="text-sm font-medium">
          Người cao tuổi
        </label>
        <select
          id="medication-profile"
          value={activeId}
          onChange={(e) => select(e.target.value)}
          className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
        >
          {profiles.map((profile) => (
            <option key={profile.id} value={profile.id}>
              {profile.full_name}
            </option>
          ))}
        </select>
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
