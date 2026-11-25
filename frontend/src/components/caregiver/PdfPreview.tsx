"use client"

import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  SearchAddIcon,
  SearchMinusIcon,
} from "@hugeicons/core-free-icons"
import { IconButton } from "@/src/components/ui/icon-button"
import { useCallback, useState } from "react"
import { Document, Page, pdfjs } from "react-pdf"
import "react-pdf/dist/Page/TextLayer.css"
import "react-pdf/dist/Page/AnnotationLayer.css"
import { LoadingState } from "@/src/components/ui/resource-state"

pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs"
const options = {
  cMapUrl: "/pdfjs/cmaps/",
  standardFontDataUrl: "/pdfjs/standard_fonts/",
  wasmUrl: "/pdfjs/wasm/",
}

export default function PdfPreview({
  url,
  onError,
}: {
  url: string
  onError: () => void
}) {
  const [pages, setPages] = useState(0)
  const [page, setPage] = useState(1)
  const [zoom, setZoom] = useState(1)
  const [width, setWidth] = useState(600)
  const observeContainer = useCallback((element: HTMLDivElement | null) => {
    if (!element) return
    const observer = new ResizeObserver(([entry]) =>
      setWidth(Math.max(150, Math.floor(entry.contentRect.width)))
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return (
    <div className="w-full min-w-0 space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <IconButton
          variant="outline"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
          icon={ArrowLeft01Icon}
          label="Trang trước"
        />
        <span className="text-sm">
          Trang {page} / {pages || "…"}
        </span>
        <IconButton
          variant="outline"
          disabled={page >= pages}
          onClick={() => setPage(page + 1)}
          icon={ArrowRight01Icon}
          label="Trang sau"
        />
        <IconButton
          variant="outline"
          disabled={zoom <= 0.5}
          onClick={() => setZoom(zoom - 0.25)}
          icon={SearchMinusIcon}
          label="Thu nhỏ"
        />
        <span className="text-sm">{Math.round(zoom * 100)}%</span>
        <IconButton
          variant="outline"
          disabled={zoom >= 3}
          onClick={() => setZoom(zoom + 0.25)}
          icon={SearchAddIcon}
          label="Phóng to"
        />
      </div>
      <div
        className="relative max-h-[65dvh] w-full min-w-0 overflow-auto rounded-xl bg-muted p-2 [contain:inline-size]"
        style={{ scrollbarGutter: "stable" }}
        ref={observeContainer}
      >
        <Document
          file={url}
          options={options}
          suspense={false}
          loading={<LoadingState />}
          onLoadSuccess={({ numPages }) => {
            setPages(numPages)
            setPage(1)
          }}
          onLoadError={onError}
        >
          <Page
            pageNumber={page}
            width={width * zoom}
            loading={<LoadingState />}
            onLoadError={onError}
            onRenderError={onError}
          />
        </Document>
      </div>
    </div>
  )
}
