const packageNamePattern = /^[a-z][a-z0-9_]*(?:\.[a-z][a-z0-9_]*)+$/i
const fingerprintPattern = /^(?:[0-9A-F]{2}:){31}[0-9A-F]{2}$/
const headers = { "Cache-Control": "no-store" }
const hestiaAndroidApp = {
  host: "fe-do-an-tn-iota.vercel.app",
  packageName: "app.vercel.fe_do_an_tn_iota.twa",
  fingerprint: "3F:6A:22:5A:54:D2:38:5E:79:A0:8E:90:E1:4F:75:DA:99:CB:EF:12:DF:3D:8F:95:7A:3A:1E:C4:60:DC:04:65",
}

export function GET(request: Request) {
  const configuredPackage = process.env.TWA_ANDROID_PACKAGE
  const configuredFingerprints = process.env.TWA_ANDROID_SHA256_FINGERPRINTS
  const useHestiaApp =
    configuredPackage === undefined &&
    configuredFingerprints === undefined &&
    request.headers.get("host") === hestiaAndroidApp.host
  const packageName = useHestiaApp
    ? hestiaAndroidApp.packageName
    : configuredPackage?.trim()
  const fingerprints = useHestiaApp
    ? [hestiaAndroidApp.fingerprint]
    : (configuredFingerprints?.split(",").map((value) => value.trim().toUpperCase()) ?? [])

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
