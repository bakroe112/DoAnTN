"use client"

import { useState } from "react"
import Image from "next/image"
import { getEntryImageUrl } from "@/lib/services/community/images"
import { useResource } from "@/lib/hooks/use-resource"
import { cn } from "@/lib/utils"
import { Button } from "@/src/components/ui/button"

export function EntryImage({ path, alt, cover = false }: { path: string; alt: string; cover?: boolean }) {
  const photo = useResource(path, getEntryImageUrl, "Không thể tải ảnh đính kèm.")
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  const failed = photo.data ? failedUrl === photo.data : Boolean(photo.error)
  const className = cn(
    "relative overflow-hidden rounded-lg bg-muted",
    cover ? "aspect-[3/2] w-full max-w-72" : "w-fit max-w-[min(100%,24rem)]",
    !cover && photo.loading && "aspect-[3/2] w-full",
  )

  if (failed) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-lg bg-muted p-3 text-sm">
        <span>Không thể tải ảnh đính kèm.</span>
        <Button type="button" variant="outline" size="sm" disabled={photo.refreshing} onClick={() => {
          setFailedUrl(null)
          photo.refresh()
        }}>
          Tải lại ảnh
        </Button>
      </div>
    )
  }

  return (
    <div className={className} aria-busy={photo.loading}>
      {photo.data && (
        <Image
          src={photo.data}
          alt={alt}
          {...(cover ? { fill: true, className: "object-cover" } : {
            width: 384,
            height: 256,
            className: "h-auto max-h-56 w-auto max-w-full object-contain",
          })}
          unoptimized
          onError={() => setFailedUrl(photo.data)}
        />
      )}
    </div>
  )
}
