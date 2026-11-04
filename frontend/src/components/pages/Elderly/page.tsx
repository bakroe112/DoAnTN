"use client"

//  ElderlyPage - trang quan ly nguoi cao tuoi

import { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/browser"
import { useCareGroup } from "@/lib/hooks/use-care-group"
import type {
  ElderlyProfile,
  CreateElderlyPayload,
  UpdateElderlyPayload,
} from "@/lib/types/care-group"
import {
  getElderlyByGroup,
  createElderly,
  updateElderly,
  deleteElderly,
} from "@/lib/services/care-group"
import { ElderlyFormDialog } from "@/src/components/elderly/ElderlyFormDialog"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"
import { Skeleton } from "@/src/components/ui/skeleton"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  UserMultipleIcon,
  Add01Icon,
  Edit02Icon,
  Delete02Icon,
  UserGroupIcon,
} from "@hugeicons/core-free-icons"
import Link from "next/link"

export default function ElderlyContainerPage() {
  const { groups, currentGroup, currentGroupId, switchGroup, loading } =
    useCareGroup()

  const [user, setUser] = useState<{ id: string } | null>(null)
  const [elderlyList, setElderlyList] = useState<ElderlyProfile[]>([])
  const [elderlyLoading, setElderlyLoading] = useState(true)

  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingElderly, setEditingElderly] = useState<ElderlyProfile | null>(
    null
  )
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => {
      setUser(data.user ? { id: data.user.id } : null)
    })
  }, [])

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

  function openCreate() {
    setEditingElderly(null)
    setDialogOpen(true)
  }

  function openEdit(elderly: ElderlyProfile) {
    setEditingElderly(elderly)
    setDialogOpen(true)
  }

  async function handleSubmit(
    data: CreateElderlyPayload | UpdateElderlyPayload
  ) {
    try {
      if (editingElderly) {
        await updateElderly(editingElderly.id, data as UpdateElderlyPayload)
      } else {
        await createElderly(data as CreateElderlyPayload)
      }
      //  Reload list
      if (currentGroupId) {
        const updated = await getElderlyByGroup(currentGroupId)
        setElderlyList(updated)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Co loi xay ra")
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Ban co chac chan muon xoa nguoi cao tuoi nay?")) return
    try {
      await deleteElderly(id)
      setElderlyList((prev) => prev.filter((e) => e.id !== id))
    } catch (err) {
      setError(err instanceof Error ? err.message : "Khong the xoa")
    }
  }

  if (loading) {
    return (
      <div className="flex flex-col gap-4 p-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40" />
      </div>
    )
  }

  if (groups.length === 0) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center p-6">
        <Card className="max-w-md p-8 text-center">
          <p className="text-sm text-muted-foreground">
            Ban chua co nhom cham soc. Vui long tao nhom truoc.
          </p>
          <Link href="/">
            <Button variant="outline" className="mt-4">
              Ve Dashboard
            </Button>
          </Link>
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
            icon={UserMultipleIcon}
            className="size-5 text-muted-foreground"
          />
          <h1 className="text-xl font-semibold text-foreground">
            Nguoi cao tuoi
          </h1>
        </div>
        {isOwner && (
          <Button onClick={openCreate} size="sm">
            <HugeiconsIcon icon={Add01Icon} className="size-4" />
            Them nguoi cao tuoi
          </Button>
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

      {error && (
        <div className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {error}
        </div>
      )}

      {/*  Elderly list */}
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
            <Button onClick={openCreate} variant="outline" className="mt-4">
              <HugeiconsIcon icon={Add01Icon} className="size-4" />
              Them nguoi cao tuoi
            </Button>
          )}
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {elderlyList.map((elderly) => (
            <Card key={elderly.id} className="p-4">
              <div className="flex items-start gap-3">
                <div className="flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <HugeiconsIcon
                    icon={UserMultipleIcon}
                    className="size-6"
                  />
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
                  {elderly.phone && (
                    <p className="text-xs text-muted-foreground">
                      {elderly.phone}
                    </p>
                  )}
                  {elderly.health_conditions && (
                    <p className="mt-1 line-clamp-2 text-xs text-muted-foreground">
                      {elderly.health_conditions}
                    </p>
                  )}
                </div>
              </div>
              {isOwner && (
                <div className="mt-3 flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => openEdit(elderly)}
                  >
                    <HugeiconsIcon icon={Edit02Icon} className="size-3.5" />
                    Sua
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleDelete(elderly.id)}
                  >
                    <HugeiconsIcon icon={Delete02Icon} className="size-3.5" />
                    Xoa
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}

      {/*  Form dialog */}
      {currentGroupId && (
        <ElderlyFormDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          groupId={currentGroupId}
          elderly={editingElderly}
          onSubmit={handleSubmit}
        />
      )}

      {/*  Link ve care group */}
      <div className="pt-4">
        <Link href="/care-group">
          <Button variant="outline" size="sm">
            <HugeiconsIcon icon={UserGroupIcon} className="size-4" />
            Quan ly nhom
          </Button>
        </Link>
      </div>
    </div>
  )
}
