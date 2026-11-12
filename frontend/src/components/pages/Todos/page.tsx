"use client"

import { useCurrentUser } from "@/lib/hooks/use-current-user"
import { TodoWorkspace } from "@/src/components/todos/TodoWorkspace"
import {
  EmptyState,
  LoadError,
  PageLoading,
} from "@/src/components/ui/resource-state"

export default function TodosPage() {
  const auth = useCurrentUser()
  if (auth.loading) return <PageLoading />
  if (auth.error)
    return (
      <LoadError className="m-6" message={auth.error} retry={auth.refresh} />
    )
  if (!auth.user)
    return (
      <EmptyState
        className="p-6"
        description="Vui lòng đăng nhập để quản lý công việc cá nhân."
      />
    )
  return <TodoWorkspace key={auth.user.id} userId={auth.user.id} />
}
