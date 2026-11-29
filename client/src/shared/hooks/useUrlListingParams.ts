import { useCallback } from "react"
import { useSearchParams } from "react-router-dom"

export interface UpdateUrlParamsOptions {
  replace?: boolean
  resetPage?: boolean
  pageKey?: string
}

export function useUrlListingParams() {
  const [searchParams, setSearchParams] = useSearchParams()

  const getParam = useCallback(
    (key: string, defaultValue = ""): string => {
      const value = searchParams.get(key)
      return value !== null ? value : defaultValue
    },
    [searchParams]
  )

  const getPageParam = useCallback(
    (key = "page", defaultPage = 1): number => {
      const raw = searchParams.get(key)
      if (!raw) return defaultPage
      const parsed = Number(raw)
      if (!Number.isFinite(parsed) || parsed < 1) return defaultPage
      return Math.floor(parsed)
    },
    [searchParams]
  )

  const getNumberParam = useCallback(
    (key: string, defaultValue: number, min?: number, max?: number): number => {
      const raw = searchParams.get(key)
      if (raw === null || raw === "") return defaultValue
      const parsed = Number(raw)
      if (!Number.isFinite(parsed)) return defaultValue
      if (min !== undefined && parsed < min) return defaultValue
      if (max !== undefined && parsed > max) return defaultValue
      return parsed
    },
    [searchParams]
  )

  const updateParams = useCallback(
    (
      updates: Record<string, string | number | boolean | null | undefined>,
      options: UpdateUrlParamsOptions = {}
    ) => {
      const { replace = false, resetPage = true, pageKey = "page" } = options
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          Object.entries(updates).forEach(([key, val]) => {
            if (val === null || val === undefined || val === "" || val === false) {
              next.delete(key)
            } else {
              next.set(key, String(val))
            }
          })
          if (resetPage && !Object.prototype.hasOwnProperty.call(updates, pageKey)) {
            next.delete(pageKey)
          }
          return next
        },
        { replace }
      )
    },
    [setSearchParams]
  )

  const clearParams = useCallback(
    (keys: string[], replace = false) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          keys.forEach((k) => next.delete(k))
          return next
        },
        { replace }
      )
    },
    [setSearchParams]
  )

  const getLimitParam = useCallback(
    (defaultLimit = 10, maxLimit = 100, key = "limit"): number => {
      const raw = searchParams.get(key)
      if (!raw) return defaultLimit
      const parsed = Math.floor(Number(raw))
      if (!Number.isFinite(parsed) || parsed < 1) return defaultLimit
      return Math.min(parsed, maxLimit)
    },
    [searchParams]
  )

  return {
    searchParams,
    getParam,
    getPageParam,
    getNumberParam,
    getLimitParam,
    updateParams,
    clearParams,
  }
}
