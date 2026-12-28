"use client"

import { useState } from "react"
import { useResource } from "@/lib/hooks/use-resource"
import { listPastCareContacts } from "@/lib/services/community/care-feedback"
import { Disclosure } from "@/src/components/shared/disclosure"
import { Button } from "@/src/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/src/components/ui/dialog"
import { LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { CareFeedbackReport } from "./CareFeedbackReport"
import { CareReviews } from "./CareReviews"
import { Pagination } from "./CommunityShared"

export function PastCareContacts({ viewer }: { viewer: string }) {
  const [page, setPage] = useState(0)
  const [selected, setSelected] = useState<{ id: string; name: string } | null>(null)
  const resource = useResource(String(page), listPastCareContacts, "Không thể tải người chăm sóc đã cùng nhóm.")
  if (resource.loading) return <LoadingState />
  if (resource.error) return <LoadError message={resource.error} retry={resource.refresh} />
  const contacts = resource.data ?? []
  if (page === 0 && !contacts.length) return null
  return <Disclosure label="Người chăm sóc đã cùng nhóm" className="rounded-card border bg-card p-4">
    <ul className="divide-y">
      {contacts.map((contact) => <li key={contact.id}>
        <Button className="w-full justify-start" variant="ghost" onClick={() => setSelected(contact)}>{contact.name}</Button>
      </li>)}
    </ul>
    <Pagination page={page} hasNext={contacts.length === 20} onChange={setPage} />
    <Dialog open={Boolean(selected)} onOpenChange={(open) => { if (!open) setSelected(null) }}>
      <DialogContent>
        <DialogHeader className="pr-11">
          <div className="flex min-h-10 items-center justify-between gap-2">
            <DialogTitle className="min-w-0 wrap-anywhere">{selected?.name}</DialogTitle>
            {selected && <CareFeedbackReport key={selected.id} kind="account" target={selected.id} />}
          </div>
        </DialogHeader>
        {selected && <CareReviews key={selected.id} peer={selected.id} viewer={viewer} />}
      </DialogContent>
    </Dialog>
  </Disclosure>
}
