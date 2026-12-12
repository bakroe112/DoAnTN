"use client"

import { useState } from "react"
import { useResource } from "@/lib/hooks/use-resource"
import { useCommunityAction } from "@/lib/hooks/use-community"
import { createCareGroup, getMyCareGroups } from "@/lib/services/care-group"
import { communityWrite } from "@/lib/services/community/entries"
import { FormField } from "@/src/components/ui/form-field"
import { NativeSelect } from "@/src/components/ui/native-select"
import { Input } from "@/src/components/ui/input"
import { Button } from "@/src/components/ui/button"
import { LoadingState, LoadError } from "@/src/components/ui/resource-state"
import { ActionError } from "./CommunityShared"

export function ChatInvitation({
  conversationId,
  userId,
  onSent,
}: {
  conversationId: string
  userId: string
  onSent: () => void
}) {
  const groups = useResource(userId, getMyCareGroups, "Không thể tải nhóm chăm sóc")
  const [groupId, setGroupId] = useState("")
  const [name, setName] = useState("")
  const action = useCommunityAction()
  const owned = groups.data?.filter((g) => g.owner_id === userId) ?? []
  return (
    <details className="card-background rounded-card border bg-card p-4">
      <summary className="cursor-pointer font-medium">Mời người chăm sóc vào nhóm</summary>
      <div className="mt-4 space-y-3">
        {groups.loading ? (
          <LoadingState />
        ) : groups.error ? (
          <LoadError message={groups.error} retry={groups.refresh} />
        ) : (
          <>
            <FormField label="Nhóm của bạn">
              <NativeSelect value={groupId} onChange={(e) => setGroupId(e.target.value)}>
                <option value="">Tạo nhóm mới</option>
                {owned.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </NativeSelect>
            </FormField>
            {!groupId && (
              <FormField label="Tên nhóm mới">
                <Input maxLength={100} value={name} onChange={(e) => setName(e.target.value)} />
              </FormField>
            )}
            <p className="text-sm text-muted-foreground">
              Người chăm sóc phải chấp nhận lời mời mới được truy cập dữ liệu trong nhóm.
            </p>
            <Button
              disabled={action.busy || (!groupId && !name.trim())}
              onClick={() =>
                action.run(async () => {
                  let selected = groupId
                  if (!selected) {
                    const group = await createCareGroup(name.trim())
                    selected = group.id
                    setGroupId(selected)
                    groups.refresh()
                  }
                  await communityWrite("invite_chat", { id: conversationId, group_id: selected })
                  onSent()
                })
              }
            >
              Gửi lời mời trong chat
            </Button>
          </>
        )}
        <ActionError error={action.error} />
      </div>
    </details>
  )
}
