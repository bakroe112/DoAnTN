"use client"

import { useState } from "react"
import Link from "next/link"
import { useCommunity } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import { listEntries } from "@/lib/services/community/entries"
import { ENTRY_LABELS } from "@/lib/community/constants"
import { PageHeader } from "@/src/components/ui/page-header"
import { ButtonLink } from "@/src/components/ui/button-link"
import { NativeSelect } from "@/src/components/ui/native-select"
import { FormField } from "@/src/components/ui/form-field"
import { Input } from "@/src/components/ui/input"
import { EmptyState, LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { EntryCard } from "./EntryCard"
import { CommunityGate, Pagination } from "./CommunityShared"
import { DirectoryFilters, defaultDirectoryFilter } from "./DirectoryFilters"

export function CommunityFeed({ directory = false }: { directory?: boolean }) {
  const account = useCommunity()
  const [kind, setKind] = useState("")
  const [mine, setMine] = useState(false)
  const [region, setRegion] = useState("")
  const [filters, setFilters] = useState(defaultDirectoryFilter)
  const [page, setPage] = useState(0)
  const key = JSON.stringify({
    kind: directory ? "profile" : kind,
    mine,
    author: account.user?.id,
    region,
    page,
    ...(directory ? { ...filters, slots: filters.slot ? [filters.slot] : [] } : {}),
  })
  const entries = useResource(account.identity?.active ? key : null, listEntries, "Không thể tải bảng tin")
  return (
    <CommunityGate account={account}>
      <div className="workspace max-w-6xl space-y-5">
        <PageHeader
          title={directory ? "Tìm người chăm sóc" : "Bảng tin cộng đồng"}
          description={
            directory
              ? "Tìm hồ sơ đã duyệt theo khu vực, kỹ năng và lịch chăm sóc."
              : "Chia sẻ kiến thức, tìm người chăm sóc và giới thiệu kỹ năng."
          }
          actions={
            (!directory || account.profile?.account_role === "caregiver") && (
              <ButtonLink href={directory ? "/caregivers/profile" : "/community/new"}>
                {directory ? "Hồ sơ nhận việc của tôi" : "Viết bài mới"}
              </ButtonLink>
            )
          }
        />
        <div className="space-y-4 rounded-xl border bg-card p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            {!directory && (
              <FormField label="Loại bài">
                <NativeSelect
                  value={kind}
                  onChange={(e) => {
                    setKind(e.target.value)
                    setPage(0)
                  }}
                >
                  <option value="">Tất cả bài đăng</option>
                  {Object.entries(ENTRY_LABELS)
                    .filter(([k]) => k !== "profile")
                    .map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                </NativeSelect>
              </FormField>
            )}
            <FormField label="Khu vực">
              <Input
                value={region}
                onChange={(e) => {
                  setRegion(e.target.value)
                  setPage(0)
                }}
                placeholder="Tỉnh / thành phố"
              />
            </FormField>
            <FormField label="Hiển thị">
              <NativeSelect
                value={mine ? "mine" : "all"}
                onChange={(e) => {
                  setMine(e.target.value === "mine")
                  setPage(0)
                }}
              >
                <option value="all">Đã xuất bản</option>
                <option value="mine">Nội dung của tôi</option>
              </NativeSelect>
            </FormField>
          </div>
          {directory && (
            <DirectoryFilters
              value={filters}
              onChange={(v) => {
                setFilters(v)
                setPage(0)
              }}
            />
          )}
        </div>
        {directory && account.profile?.account_role === "owner" && (
          <p className="text-sm text-muted-foreground">
            Để nhận đề xuất phù hợp, hãy{" "}
            <Link className="underline" href="/community/new">
              đăng bài tìm người chăm sóc
            </Link>{" "}
            rồi mở mục Đề xuất trong bài đã duyệt.
          </p>
        )}
        {entries.loading ? (
          <LoadingState />
        ) : entries.error ? (
          <LoadError message={entries.error} retry={entries.refresh} />
        ) : entries.data?.length ? (
          <div className="grid items-start gap-4 lg:grid-cols-2">
            {entries.data.map((entry) => (
              <EntryCard
                key={entry.id}
                entry={entry}
                contact={
                  entry.status === "published" &&
                  entry.author_id !== account.user?.id &&
                  ((account.profile?.account_role === "owner" && ["profile", "introduction"].includes(entry.kind)) ||
                    (account.profile?.account_role === "caregiver" && entry.kind === "request"))
                }
              />
            ))}
          </div>
        ) : (
          <EmptyState description="Chưa có nội dung phù hợp. Bạn có thể thay đổi bộ lọc hoặc viết bài mới." />
        )}
        <Pagination page={page} hasNext={entries.data?.length === 20} onChange={setPage} />
      </div>
    </CommunityGate>
  )
}
