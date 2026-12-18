const MAX_FRAME_BYTES = 2 * 1024 * 1024

export async function readCameraFrames(
  body: ReadableStream<Uint8Array>, draw: (frame: Uint8Array<ArrayBuffer>) => Promise<void>,
) {
  const reader = body.getReader()
  const header = new Uint8Array(4)
  const headerView = new DataView(header.buffer)
  let headerBytes = 0
  let frame: Uint8Array<ArrayBuffer> | undefined
  let frameBytes = 0
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) throw new Error("Camera frame stream ended")
      let latest: Uint8Array<ArrayBuffer> | undefined
      let renew = false
      let offset = 0
      while (offset < value.length) {
        if (!frame) {
          const count = Math.min(header.length - headerBytes, value.length - offset)
          header.set(value.subarray(offset, offset + count), headerBytes)
          headerBytes += count
          offset += count
          if (headerBytes < header.length) break

          const size = headerView.getUint32(0)
          headerBytes = 0
          if (size === 0) {
            renew = true
            break
          }
          if (size > MAX_FRAME_BYTES) throw new Error("Camera frame is too large")
          frame = new Uint8Array(size)
        }
        const count = Math.min(frame.length - frameBytes, value.length - offset)
        frame.set(value.subarray(offset, offset + count), frameBytes)
        frameBytes += count
        offset += count
        if (frameBytes === frame.length) {
          latest = frame
          frame = undefined
          frameBytes = 0
        }
      }
      if (latest) await draw(latest)
      if (renew) return
    }
  } finally {
    void reader.cancel().catch(() => undefined)
  }
}
