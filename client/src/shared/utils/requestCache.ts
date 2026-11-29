interface CacheEntry<T> {
  data: T
  timestamp: number
}

const responseCache = new Map<string, CacheEntry<unknown>>()
const inFlightRequests = new Map<string, Promise<unknown>>()

export async function cachedRequest<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs = 0
): Promise<T> {
  if (ttlMs > 0) {
    const cached = responseCache.get(key)
    if (cached && Date.now() - cached.timestamp < ttlMs) {
      return cached.data as T
    }
  }

  const existingInFlight = inFlightRequests.get(key)
  if (existingInFlight) {
    return existingInFlight as Promise<T>
  }

  const promise = fetcher()
    .then((data) => {
      if (ttlMs > 0) {
        responseCache.set(key, { data, timestamp: Date.now() })
      }
      return data
    })
    .finally(() => {
      inFlightRequests.delete(key)
    })

  inFlightRequests.set(key, promise)
  return promise
}

export function setCacheValue<T>(key: string, data: T): void {
  responseCache.set(key, { data, timestamp: Date.now() })
}

export function invalidateCache(keyPrefix?: string): void {
  if (!keyPrefix) {
    responseCache.clear()
    return
  }
  for (const key of responseCache.keys()) {
    if (key.startsWith(keyPrefix)) {
      responseCache.delete(key)
    }
  }
}
