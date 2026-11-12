"use client"

import { useCallback, useState } from "react"
import { Document, Page, pdfjs } from "react-pdf"
import "react-pdf/dist/Page/TextLayer.css"
import "react-pdf/dist/Page/AnnotationLayer.css"
import { Button } from "@/src/components/ui/button"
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
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => setPage(page - 1)}
        >
          Trang trước
        </Button>
        <span className="text-sm">
          Trang {page} / {pages || "…"}
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= pages}
          onClick={() => setPage(page + 1)}
        >
          Trang sau
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={zoom <= 0.5}
          onClick={() => setZoom(zoom - 0.25)}
          aria-label="Thu nhỏ"
        >
          −
        </Button>
        <span className="text-sm">{Math.round(zoom * 100)}%</span>
        <Button
          variant="outline"
          size="sm"
          disabled={zoom >= 3}
          onClick={() => setZoom(zoom + 0.25)}
          aria-label="Phóng to"
        >
          +
        </Button>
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
