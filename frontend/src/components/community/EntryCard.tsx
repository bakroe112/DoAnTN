"use client"

import Link from "next/link"
import { BubbleChatIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import type { CommunityEntry } from "@/lib/types/community"
import { CARE_SKILLS, ENTRY_LABELS, STATUS_LABELS, displayPrice, displayTime } from "@/lib/community/constants"
import { Card } from "@/src/components/ui/card"
import { ButtonLink } from "@/src/components/ui/button-link"
import { ContactButton } from "./ContactButton"
import { EntryImage } from "./EntryImage"
import { ProfileAvatar } from "../account/ProfileAvatar"
import type { RatingSummary } from "@/lib/types/care-feedback"
import { PublicAuthorProfile } from "./PublicAuthorProfile"
import { CareRatingBadge } from "./CareRatingBadge"

export function EntryCard({
  entry,
  contact = false,
  moderation = false,
  timeline = false,
  rating,
}: {
  entry: CommunityEntry
  contact?: boolean
  moderation?: boolean
  timeline?: boolean
  rating?: RatingSummary
}) {
  const href = moderation ? `/admin/content/${entry.id}` : `/community/${entry.id}`
  const canContact = contact && !moderation && entry.is_open

  if (timeline) {
    const canComment = entry.status === "published" && entry.kind !== "profile"
    return (
      <article className="space-y-2.5 px-3 py-4 sm:px-5 sm:py-5">
        <div className="flex items-start gap-3 sm:gap-4">
          <PublicAuthorProfile kind="entry" id={entry.id} name={entry.author_name} avatar={entry.avatar_url}
            avatarClassName="size-10 sm:size-11">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 wrap-anywhere">
              <time dateTime={entry.created_at} className="text-meta tabular-nums text-muted-foreground">
                {displayTime(entry.created_at)}
              </time>
            </div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-meta text-muted-foreground">
              <span className="font-medium text-brand-ink">{ENTRY_LABELS[entry.kind]}</span>
              {entry.status !== "published" && <span>{STATUS_LABELS[entry.status]}</span>}
              {!entry.is_open && <span>Đã đóng / ngừng nhận việc</span>}
            </div>
          </PublicAuthorProfile>
        </div>
        <div className="space-y-2.5 sm:pl-[3.75rem]">
          <h2 className="text-base leading-snug font-semibold wrap-anywhere">
            <Link className="rounded underline-offset-4 hover:underline" href={href}>
              {entry.title}
            </Link>
          </h2>
          <p className="text-body line-clamp-5 wrap-anywhere whitespace-pre-wrap">{entry.body}</p>
          {entry.image_path && <EntryImage path={entry.image_path} alt={`Ảnh đính kèm: ${entry.title}`} cover />}
          {entry.kind !== "knowledge" && <EntryCarePreview entry={entry} />}
          {(canComment || canContact) && (
            <div className="-ml-2 flex flex-wrap items-start gap-x-2 gap-y-1">
              {canComment && (
                <ButtonLink
                  variant="ghost"
                  size="lg"
                  className="rounded-full px-2 text-muted-foreground hover:text-brand-ink"
                  href={`${href}#binh-luan`}
                  scroll={false}
                >
                  <HugeiconsIcon icon={BubbleChatIcon} aria-hidden="true" />
                  Bình luận
                </ButtonLink>
              )}
              {canContact && <ContactButton entryId={entry.id} compact />}
            </div>
          )}
        </div>
      </article>
    )
  }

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
          href={href}
        >
          {entry.title}
        </Link>
      </h2>
      <div className="flex items-center gap-2">
        {moderation ? <>
          <ProfileAvatar name={entry.author_name} src={entry.avatar_url} className="size-8" />
          <p className="text-sm text-muted-foreground">{entry.author_name} · {displayTime(entry.created_at)}</p>
        </> : <PublicAuthorProfile kind="entry" id={entry.id} name={entry.author_name} avatar={entry.avatar_url}
          avatarClassName="size-8">
          <time className="ml-2 text-sm text-muted-foreground" dateTime={entry.created_at}>{displayTime(entry.created_at)}</time>
        </PublicAuthorProfile>}
      </div>
      {rating && <CareRatingBadge summary={rating} />}
      <p className="line-clamp-3 text-sm leading-relaxed wrap-anywhere whitespace-pre-wrap">{entry.body}</p>
      {entry.image_path && <EntryImage path={entry.image_path} alt={`Ảnh đính kèm: ${entry.title}`} cover />}
      {entry.kind !== "knowledge" && <EntryCarePreview entry={entry} />}
      {entry.score !== undefined && (
        <div className="rounded-lg bg-surface-secondary p-3 text-sm text-supporting-ink">
          <p className="font-semibold tabular-nums">Điểm phù hợp: {entry.score}/100</p>
          <p>{entry.reasons?.join(" · ")}</p>
        </div>
      )}
      {canContact && <ContactButton entryId={entry.id} />}
    </Card>
  )
}

function EntryCarePreview({ entry }: { entry: CommunityEntry }) {
  return (
    <div className="space-y-2 text-sm wrap-anywhere">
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
  )
}
