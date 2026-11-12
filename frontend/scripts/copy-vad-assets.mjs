import { copyFile, mkdir, readdir } from "node:fs/promises"
import { resolve, join } from "node:path"
import "./copy-pdf-assets.mjs"

const root = process.cwd()

const vadSource = resolve(root, "node_modules/@ricky0123/vad-web/dist")
const ortSource = resolve(root, "node_modules/onnxruntime-web/dist")
const destination = resolve(root, "public/vad")

await mkdir(destination, { recursive: true })

const vadFiles = [
  "vad.worklet.bundle.min.js",
  "silero_vad_v5.onnx",
  "silero_vad_legacy.onnx",
]

for (const file of vadFiles) {
  await copyFile(join(vadSource, file), join(destination, file))
}

const ortFiles = await readdir(ortSource)

for (const file of ortFiles) {
  if (file.endsWith(".wasm") || file.endsWith(".mjs")) {
    await copyFile(join(ortSource, file), join(destination, file))
  }
}

console.log("VAD assets copied to public/vad")
