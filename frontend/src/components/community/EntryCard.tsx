"use client"

import Link from "next/link"
import type { CommunityEntry } from "@/lib/types/community"
import { CARE_SKILLS, ENTRY_LABELS, STATUS_LABELS, displayPrice, displayTime } from "@/lib/community/constants"
import { Card } from "@/src/components/ui/card"
import { ContactButton } from "./ContactButton"
import { ProfileAvatar } from "../account/ProfileAvatar"

export function EntryCard({
  entry,
  contact = false,
  moderation = false,
}: {
  entry: CommunityEntry
  contact?: boolean
  moderation?: boolean
}) {
  return (
    <Card className="min-w-0 space-y-3 p-4 sm:p-5">
      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
        <span>{ENTRY_LABELS[entry.kind]}</span>
        <span>· {STATUS_LABELS[entry.status]}</span>
        {!entry.is_open && <span>· Đã đóng / ngừng nhận việc</span>}
      </div>
      <h2 className="text-lg font-semibold wrap-anywhere">
        <Link
          className="rounded hover:underline focus-visible:outline-2 focus-visible:outline-ring"
          href={moderation ? `/admin/content/${entry.id}` : `/community/${entry.id}`}
        >
          {entry.title}
        </Link>
      </h2>
      <div className="flex items-center gap-2">
        <ProfileAvatar name={entry.author_name} src={entry.avatar_url} className="size-8" />
        <p className="text-sm text-muted-foreground">
          {entry.author_name} · {displayTime(entry.created_at)}
        </p>
      </div>
      <p className="line-clamp-3 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap">{entry.body}</p>
      {entry.kind !== "knowledge" && (
        <div className="space-y-2 text-sm">
          <p>
            {entry.criteria.region}
            {entry.criteria.district ? ` · ${entry.criteria.district}` : ""} · {displayPrice(entry.criteria)} ·{" "}
            {entry.criteria.years} năm kinh nghiệm
          </p>
          <div className="flex flex-wrap gap-1.5">
            {entry.criteria.skills.map((skill) => (
              <span key={skill} className="rounded-full bg-brand-soft px-2 py-1 text-xs text-brand-ink">
                {CARE_SKILLS[skill] ?? skill}
              </span>
            ))}
          </div>
        </div>
      )}
      {entry.score !== undefined && (
        <div className="rounded-lg bg-success-soft p-3 text-sm text-success-ink">
          <p className="font-semibold">Điểm phù hợp: {entry.score}/100</p>
          <p>{entry.reasons?.join(" · ")}</p>
        </div>
      )}
      {contact && !moderation && entry.is_open && <ContactButton entryId={entry.id} />}
    </Card>
  )
}
