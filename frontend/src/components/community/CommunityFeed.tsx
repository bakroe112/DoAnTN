"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { PencilEdit02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { useCommunity } from "@/lib/hooks/use-community"
import { useResource } from "@/lib/hooks/use-resource"
import { listEntries } from "@/lib/services/community/entries"
import { loadRatingSummaries } from "@/lib/services/community/care-feedback"
import { ENTRY_LABELS } from "@/lib/community/constants"
import { cn } from "@/lib/utils"
import { PageHeader } from "@/src/components/ui/page-header"
import { Button } from "@/src/components/ui/button"
import { ButtonLink } from "@/src/components/ui/button-link"
import { NativeSelect } from "@/src/components/ui/native-select"
import { FormField } from "@/src/components/ui/form-field"
import { EmptyState, LoadError, LoadingState } from "@/src/components/ui/resource-state"
import { EntryCard } from "./EntryCard"
import { CommunityGate, Pagination } from "./CommunityShared"
import { DirectoryFilters, defaultDirectoryFilter, type DirectoryFilter } from "./DirectoryFilters"
import { RegionFilter } from "./RegionFilter"

export function CommunityFeed({ directory = false }: { directory?: boolean }) {
  const account = useCommunity()
  const [kind, setKind] = useState("")
  const [filters, setFilters] = useState(defaultDirectoryFilter)
  const { mine, region, ...directoryFilters } = filters
  const [page, setPage] = useState(0)
  const key = JSON.stringify({
    kind: directory ? "profile" : kind,
    mine,
    author: account.user?.id,
    region,
    page,
    ...(directory ? directoryFilters : {}),
  })
  const entries = useResource(account.identity?.active ? key : null, listEntries, "Không thể tải bảng tin")
  const ratings = useResource(directory && account.role === "owner" && entries.data?.length
    ? JSON.stringify(entries.data.map((entry) => entry.author_id)) : null, loadRatingSummaries, "Không thể tải điểm đánh giá")
  const refreshRatings = ratings.refresh
  useEffect(() => {
    window.addEventListener("care-rating-changed", refreshRatings)
    window.addEventListener("focus", refreshRatings)
    return () => {
      window.removeEventListener("care-rating-changed", refreshRatings)
      window.removeEventListener("focus", refreshRatings)
    }
  }, [refreshRatings])
  function updateFilters(patch: Partial<DirectoryFilter>) {
    setFilters((current) => ({ ...current, ...patch }))
    setPage(0)
  }

  return (
    <CommunityGate account={account}>
      <div className={cn("workspace space-y-5", directory ? "max-w-6xl" : "lg:max-w-[70%]")}>
        <PageHeader
          title={directory ? "Tìm người chăm sóc" : "Bảng tin cộng đồng"}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              {directory && <DirectoryFilters value={filters} onChange={updateFilters} />}
              {(!directory || account.profile?.account_role === "caregiver") && (
                <ButtonLink
                  href={directory ? "/caregivers/profile" : "/community/new"}
                  size={directory ? "default" : "lg"}
                  className={directory ? undefined : "rounded-full"}
                >
                  {!directory && <HugeiconsIcon icon={PencilEdit02Icon} aria-hidden="true" />}
                  {directory ? "Hồ sơ nhận việc của tôi" : "Viết bài mới"}
                </ButtonLink>
              )}
            </div>
          }
        />
        {!directory && (
          <div className="card-background rounded-card border bg-card">
            <div
              role="group"
              aria-label="Hiển thị bài đăng"
              className="grid grid-cols-2 overflow-hidden rounded-t-[calc(var(--card-radius)-1px)] border-b"
            >
              {([false, true] as const).map((ownPosts) => (
                <Button
                  key={String(ownPosts)}
                  type="button"
                  variant="ghost"
                  aria-pressed={mine === ownPosts}
                  onClick={() => updateFilters({ mine: ownPosts })}
                  className="h-12 rounded-none text-muted-foreground focus-visible:z-10 focus-visible:-outline-offset-2 aria-pressed:bg-brand-soft aria-pressed:font-semibold aria-pressed:text-brand-ink"
                >
                  {ownPosts ? "Bài của tôi" : "Đã xuất bản"}
                </Button>
              ))}
            </div>
            <div className="grid gap-3 p-4 min-[360px]:grid-cols-[1.2fr_1fr] sm:px-5">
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
              <RegionFilter
                value={region}
                onChange={(next) => updateFilters({ region: next })}
              />
            </div>
          </div>
        )}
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
          <ul
            role="list"
            aria-label={directory ? "Hồ sơ người chăm sóc" : "Bài đăng cộng đồng"}
            className={directory ? "grid items-start gap-4 lg:grid-cols-2" : "divide-y card-background rounded-card border bg-card"}
          >
            {entries.data.map((entry) => (
              <li key={entry.id} className="min-w-0">
                <EntryCard
                  entry={entry}
                  timeline={!directory}
                  rating={ratings.data?.[entry.author_id]}
                  contact={
                    entry.status === "published" &&
                    entry.author_id !== account.user?.id &&
                    ((account.profile?.account_role === "owner" && ["profile", "introduction"].includes(entry.kind)) ||
                      (account.profile?.account_role === "caregiver" && entry.kind === "request"))
                  }
                />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState description="Chưa có nội dung phù hợp. Bạn có thể thay đổi bộ lọc hoặc viết bài mới." />
        )}
        <Pagination page={page} hasNext={entries.data?.length === 20} onChange={setPage} />
      </div>
    </CommunityGate>
  )
}
