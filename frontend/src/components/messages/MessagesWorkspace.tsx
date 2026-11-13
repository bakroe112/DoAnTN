"use client"

import { useGroupMessages } from "@/lib/hooks/use-group-messages"
import { Button } from "@/src/components/ui/button"
import { Card } from "@/src/components/ui/card"
import { LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { MessageComposer } from "./MessageComposer"
import { MessageList } from "./MessageList"

export function MessagesWorkspace({
  groupId,
  userId,
}: {
  groupId: string
  userId: string
}) {
  const messages = useGroupMessages(userId, groupId)
  return (
    <Card className="min-w-0 gap-0 overflow-hidden py-0">
      {!messages.connected && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-sm text-muted-foreground">
          <p role="status">Đang kết nối tin nhắn trực tiếp...</p>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={messages.reconnect}
          >
            Kết nối lại
          </Button>
        </div>
      )}
      {messages.loading ? (
        <LoadingState className="p-4">Đang tải tin nhắn...</LoadingState>
      ) : messages.error ? (
        <LoadError
          className="m-4"
          message={messages.error}
          retry={messages.refresh}
        />
      ) : (
        <MessageList messages={messages.data ?? []} userId={userId} />
      )}
      {messages.refreshError && (
        <LoadError
          className="m-4"
          message={messages.refreshError}
          retry={messages.refresh}
        />
      )}
      <MessageComposer
        userId={userId}
        groupId={groupId}
        onSent={messages.refresh}
      />
    </Card>
  )
}
