"use client"

import { ViewIcon } from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useState, type ReactNode } from "react"
import { Input } from "@/src/components/ui/input"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/src/components/ui/sheet"
import { ReportTable } from "./ReportTable"

export function ReportObjectTable<T extends { id: string; name: string }>({
  caption,
  firstColumn,
  columns,
  items,
  values,
  totals,
  detail,
  description,
  search = true,
}: {
  caption: string
  firstColumn: string
  columns: string[]
  items: T[]
  values: (item: T) => ReactNode[]
  totals?: (items: T[]) => ReactNode[]
  detail: (item: T) => ReactNode
  description: string
  search?: boolean
}) {
  const [query, setQuery] = useState("")
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = items.find((item) => item.id === selectedId)
  const filtered = items.filter((item) =>
    item.name
      .toLocaleLowerCase("vi")
      .includes(query.trim().toLocaleLowerCase("vi"))
  )
  return (
    <Sheet
      open={!!selected}
      onOpenChange={(open) => {
        if (!open) setSelectedId(null)
      }}
    >
      <div className="min-w-0 space-y-3">
        {search && (
          <Input
            type="search"
            className="max-w-sm"
            aria-label={`Tìm kiếm ${caption}`}
            placeholder="Tìm theo tên..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        )}
        <ReportTable
          key={query}
          caption={caption}
          firstColumn={firstColumn}
          columns={[...columns, "Chi tiết"]}
          rows={filtered.map((item) => ({
            key: item.id,
            label: item.name,
            values: [
              ...values(item),
              <SheetTrigger
                key="detail"
                onClick={() => setSelectedId(item.id)}
                render={
                  <IconButton
                    variant="outline"
                    size="icon-sm"
                    icon={ViewIcon}
                    label={`Xem chi tiết ${item.name}`}
                  />
                }
              />,
            ],
          }))}
          totals={totals ? [...totals(filtered), ""] : undefined}
          totalsLabel="Tổng kết quả đang hiển thị"
        />
      </div>
      {selected && (
        <SheetContent
          className="overflow-y-auto data-[side=right]:w-full data-[side=right]:sm:max-w-3xl"
          side="right"
        >
          <SheetHeader>
            <SheetTitle className="pr-8 break-words">
              {selected.name}
            </SheetTitle>
            <SheetDescription>{description}</SheetDescription>
          </SheetHeader>
          <div
            key={selected.id}
            className="min-w-0 space-y-5 px-4 pb-6 sm:px-6"
          >
            {detail(selected)}
          </div>
        </SheetContent>
      )}
    </Sheet>
  )
}
