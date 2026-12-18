//  This worker handles push only; it does not cache application responses.
self.addEventListener("install", () => self.skipWaiting())
self.addEventListener("activate", (event) =>
  event.waitUntil(self.clients.claim())
)

function openState() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("eldercare-push", 1)
    request.onupgradeneeded = () => request.result.createObjectStore("state")
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function currentOwner() {
  const db = await openState()
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction("state").objectStore("state").get("owner")
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  } finally {
    db.close()
  }
}

async function rememberDose(payload) {
  const db = await openState()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction("state", "readwrite")
      const store = transaction.objectStore("state")
      const key = `dose:${payload.userId}:${payload.doseId}`
      const read = store.get(key)
      let fresh = false
      read.onsuccess = () => {
        fresh = !read.result
        if (fresh) store.put(Date.parse(payload.expiresAt), key)
      }
      //  Prune old deduplication records to keep the store bounded.
      const cursor = store.openCursor()
      cursor.onsuccess = () => {
        const entry = cursor.result
        if (!entry) return
        if (String(entry.key).startsWith("dose:") && entry.value < Date.now())
          entry.delete()
        entry.continue()
      }
      transaction.oncomplete = () => resolve(fresh)
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    db.close()
  }
}

function notificationUrl(value, kind) {
  const pathname = kind === "fall"
    ? "/camera-check"
    : kind === "appointment" ? "/todos" : "/medications"
  try {
    const url = new URL(value, self.location.origin)
    if (url.origin === self.location.origin && url.pathname === pathname)
      return url.href
  } catch {
    //  Invalid payload navigation falls back to the corresponding workspace.
  }
  return new URL(
    kind === "appointment" ? "/todos?tab=appointments" : pathname,
    self.location.origin
  ).href
}

self.addEventListener("push", (event) => {
  event.waitUntil(
    (async () => {
      let payload
      try {
        payload = event.data?.json()
      } catch {
        return
      }
      if (
        !payload ||
        typeof payload.doseId !== "string" ||
        typeof payload.userId !== "string" ||
        typeof payload.title !== "string" ||
        typeof payload.body !== "string" ||
        !Number.isFinite(Date.parse(payload.expiresAt)) ||
        Date.parse(payload.expiresAt) <= Date.now()
      )
        return
      if (
        (await currentOwner()) !== payload.userId ||
        !(await rememberDose(payload))
      )
        return
      await self.registration.showNotification(payload.title, {
        body: payload.body,
        icon: "/favicon.ico",
        tag: payload.doseId,
        renotify: false,
        data: {
          url: notificationUrl(payload.url, payload.kind),
          kind: payload.kind,
          userId: payload.userId,
        },
      })
    })()
  )
})

self.addEventListener("notificationclick", (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      if ((await currentOwner()) !== event.notification.data?.userId) return
      const target = notificationUrl(
        event.notification.data?.url,
        event.notification.data?.kind
      )
      const windows = await self.clients.matchAll({
        type: "window",
        includeUncontrolled: true,
      })
      const existing = windows.find(
        (client) => new URL(client.url).origin === self.location.origin
      )
      if (existing) {
        await existing.navigate(target)
        await existing.focus()
      } else await self.clients.openWindow(target)
    })()
  )
})
