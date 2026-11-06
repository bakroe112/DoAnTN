//  The worker reads the same store before displaying account-specific payloads.
export function pushDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("eldercare-push", 1)
    request.onupgradeneeded = () => request.result.createObjectStore("state")
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function pushOwner(
  userId?: string | null
): Promise<string | null> {
  const database = await pushDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(
        "state",
        userId === undefined ? "readonly" : "readwrite"
      )
      const store = transaction.objectStore("state")
      const request =
        userId === undefined ? store.get("owner") : store.put(userId, "owner")
      let owner: string | null = null
      request.onsuccess = () => {
        owner = userId === undefined ? (request.result ?? null) : userId
      }
      transaction.oncomplete = () => resolve(owner)
      transaction.onerror = () => reject(transaction.error)
      transaction.onabort = () => reject(transaction.error)
    })
  } finally {
    database.close()
  }
}

export function pushSupported() {
  return (
    typeof window !== "undefined" &&
    window.isSecureContext &&
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window
  )
}

export function pushEnabled(userId: string) {
  return localStorage.getItem(`eldercare:push:${userId}`) === "on"
}

export async function lockPush<T>(operation: () => Promise<T>): Promise<T> {
  if (navigator.locks)
    return await navigator.locks.request("eldercare-push", operation)
  return operation()
}
