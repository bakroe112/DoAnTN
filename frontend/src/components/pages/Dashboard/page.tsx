"use client"

//  Dashboard - hien thi elderly profiles cua user, co group selector

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/browser"
import { useCareGroup } from "@/lib/hooks/use-care-group"
import type { ElderlyProfile } from "@/lib/types/care-group"
import { getElderlyByGroup, createCareGroup } from "@/lib/services/care-group"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"
import { Skeleton } from "@/src/components/ui/skeleton"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  DashboardSquare01Icon,
  UserMultipleIcon,
  Add01Icon,
  UserGroupIcon,
  Cancel01Icon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"

export default function DashboardContainerPage() {
  const router = useRouter()
  const { groups, currentGroup, currentGroupId, switchGroup, loading } =
    useCareGroup()

  const [user, setUser] = useState<{ id: string } | null>(null)
  const [elderlyList, setElderlyList] = useState<ElderlyProfile[]>([])
  const [elderlyLoading, setElderlyLoading] = useState(true)

  const [showCreateGroup, setShowCreateGroup] = useState(false)
  const [groupName, setGroupName] = useState("")
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ? { id: data.user.id } : null)
    })
  }, [])

  //  Load elderly khi co group
  useEffect(() => {
    if (!currentGroupId) {
      setElderlyList([])
      setElderlyLoading(false)
      return
    }

    setElderlyLoading(true)
    getElderlyByGroup(currentGroupId)
      .then(setElderlyList)
      .catch(() => setElderlyList([]))
      .finally(() => setElderlyLoading(false))
  }, [currentGroupId])

  const isOwner =
    user && currentGroup ? user.id === currentGroup.owner_id : false

  async function handleCreateGroup() {
    if (!groupName.trim()) return
    setCreating(true)
    try {
      await createCareGroup(groupName.trim())
      setShowCreateGroup(false)
      setGroupName("")
      window.location.reload()
    } catch {
      //  Error xu ly o day
    } finally {
      setCreating(false)
    }
  }

  //  Loading state
  if (loading) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      </div>
    )
  }

  //  Chua co care group - onboarding
  if (groups.length === 0) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-6">
        <Card className="max-w-md p-8 text-center">
          <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/10">
            <HugeiconsIcon icon={UserGroupIcon} className="size-7 text-primary" />
          </div>
          <h2 className="text-xl font-semibold text-foreground">
            Chao mung den ElderCare AI
          </h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Ban chua co nhom cham soc nao. Tao nhom de bat dau quan ly nguoi cao
            tuoi.
          </p>
          {showCreateGroup ? (
            <div className="mt-6 flex flex-col gap-3">
              <input
                type="text"
                placeholder="Ten nhom (vd: Gia dinh Nguyen)"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm"
                autoFocus
              />
              <div className="flex gap-2">
                <Button
                  onClick={handleCreateGroup}
                  disabled={creating || !groupName.trim()}
                  className="flex-1"
                >
                  {creating ? "Dang tao..." : "Tao nhom"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => {
                    setShowCreateGroup(false)
                    setGroupName("")
                  }}
                >
                  <HugeiconsIcon icon={Cancel01Icon} className="size-4" />
                </Button>
              </div>
            </div>
          ) : (
            <Button
              className="mt-6"
              onClick={() => setShowCreateGroup(true)}
            >
              <HugeiconsIcon icon={Add01Icon} className="size-4" />
              Tao nhom cham soc
            </Button>
          )}
        </Card>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6 p-6">
      {/*  Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <HugeiconsIcon
            icon={DashboardSquare01Icon}
            className="size-5 text-muted-foreground"
          />
          <h1 className="text-xl font-semibold text-foreground">Dashboard</h1>
        </div>
        {isOwner && (
          <Link href="/elderly">
            <Button variant="outline" size="sm">
              <HugeiconsIcon icon={UserMultipleIcon} className="size-4" />
              Quan ly nguoi cao tuoi
            </Button>
          </Link>
        )}
      </div>

      {/*  Group selector */}
      {groups.length > 1 && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Nhom:</span>
          <select
            value={currentGroupId ?? ""}
            onChange={(e) => switchGroup(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
          >
            {groups.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {/*  Group context */}
      {currentGroup && (
        <p className="text-sm text-muted-foreground">
          Dang xem:{" "}
          <span className="font-medium text-foreground">
            {currentGroup.name}
          </span>
        </p>
      )}

      {/*  Elderly grid */}
      {elderlyLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-40" />
          <Skeleton className="h-40" />
        </div>
      ) : elderlyList.length === 0 ? (
        <Card className="p-8 text-center">
          <p className="text-sm text-muted-foreground">
            Chua co nguoi cao tuoi nao trong nhom nay.
          </p>
          {isOwner && (
            <Link href="/elderly">
              <Button variant="outline" className="mt-4">
                <HugeiconsIcon icon={Add01Icon} className="size-4" />
                Them nguoi cao tuoi
              </Button>
            </Link>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {elderlyList.map((elderly) => (
            <Link key={elderly.id} href={`/elderly?id=${elderly.id}`}>
              <Card className="cursor-pointer p-4 transition-colors hover:bg-accent">
                <div className="flex items-start gap-3">
                  <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                    <HugeiconsIcon icon={UserMultipleIcon} className="size-6" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-medium text-foreground">
                      {elderly.full_name}
                    </h3>
                    {elderly.date_of_birth && (
                      <p className="text-sm text-muted-foreground">
                        {new Date().getFullYear() -
                          new Date(elderly.date_of_birth).getFullYear()}{" "}
                        tuoi
                      </p>
                    )}
                    {elderly.health_conditions && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                        {elderly.health_conditions}
                      </p>
                    )}
                  </div>
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}

      {/*  Quick links */}
      <div className="flex flex-wrap gap-3 pt-4">
        <Link href="/care-group">
          <Button variant="outline" size="sm">
            <HugeiconsIcon icon={UserGroupIcon} className="size-4" />
            Quan ly nhom
          </Button>
        </Link>
        {isOwner && (
          <Link href="/medications">
            <Button variant="outline" size="sm">
              <HugeiconsIcon icon={DashboardSquare01Icon} className="size-4" />
              Quan ly thuoc
            </Button>
          </Link>
        )}
      </div>
    </div>
  )
}
