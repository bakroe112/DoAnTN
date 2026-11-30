const packageNamePattern = /^[a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)+$/i
const fingerprintPattern = /^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/
const headers = { "Cache-Control": "no-store" }

export function GET() {
  const packageName = process.env.TWA_ANDROID_PACKAGE?.trim()
  const fingerprints =
    process.env.TWA_ANDROID_SHA256_FINGERPRINTS?.split(",").map((value) =>
      value.trim().toUpperCase()
    ) ?? []

  if (
    !packageName ||
    !packageNamePattern.test(packageName) ||
    !fingerprints.length ||
    !fingerprints.every((value) => fingerprintPattern.test(value))
  ) {
    return Response.json([], { status: 404, headers })
  }

  return Response.json(
    [
      {
        relation: ["delegate_permission/common.handle_all_urls"],
        target: {
          namespace: "android_app",
          package_name: packageName,
          sha256_cert_fingerprints: [...new Set(fingerprints)],
        },
      },
    ],
    { headers }
  )
}
