export const EVIDENCE_BUCKET = "care-review-evidence"
export const EVIDENCE_LIMIT = 5 * 1024 * 1024
export const EVIDENCE_FORMATS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
}

export function matchesEvidence(bytes: Uint8Array, path: string) {
  const tag = (start: number, end: number) => String.fromCharCode(...bytes.slice(start, end))
  switch (path.split(".").at(-1)) {
    case "jpg": return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    case "png": return bytes[0] === 137 && tag(1, 8) === "PNG\r\n\x1a\n"
    case "webp": return tag(0, 4) === "RIFF" && tag(8, 12) === "WEBP"
    case "pdf": return tag(0, 5) === "%PDF-"
    default: return false
  }
}
