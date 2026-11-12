import { copyFile, mkdir, readdir } from "node:fs/promises"
import { createRequire } from "node:module"
import { dirname, join } from "node:path"

const require = createRequire(import.meta.url)
const source = dirname(require.resolve("pdfjs-dist/package.json"))
const destination = new URL("../public/pdfjs/", import.meta.url)
await mkdir(destination, { recursive: true })
await copyFile(
  join(source, "build/pdf.worker.min.mjs"),
  new URL("pdf.worker.min.mjs", destination)
)
for (const directory of ["cmaps", "standard_fonts", "wasm"]) {
  const target = new URL(`${directory}/`, destination)
  await mkdir(target, { recursive: true })
  for (const name of await readdir(join(source, directory)))
    await copyFile(join(source, directory, name), new URL(name, target))
}
console.log("PDF.js worker and supporting assets copied to public/pdfjs")
