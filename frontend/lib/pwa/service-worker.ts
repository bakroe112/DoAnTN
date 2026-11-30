export async function registerServiceWorker() {
  if (!window.isSecureContext || !("serviceWorker" in navigator)) return null

  await navigator.serviceWorker.register("/sw.js", {
    scope: "/",
    updateViaCache: "none",
  })
  return navigator.serviceWorker.ready
}
