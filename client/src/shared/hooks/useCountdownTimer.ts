import { useState, useEffect, useCallback } from "react"

function readRemainingSeconds(storageKey: string | undefined, fallbackSeconds: number): number {
  if (!storageKey) return fallbackSeconds
  try {
    const raw = sessionStorage.getItem(storageKey)
    if (raw) {
      const targetMs = Number(raw)
      if (!Number.isNaN(targetMs)) {
        return Math.max(0, Math.ceil((targetMs - Date.now()) / 1000))
      }
    }
    const targetMs = Date.now() + fallbackSeconds * 1000
    sessionStorage.setItem(storageKey, String(targetMs))
  } catch {
    // Ignore storage errors
  }
  return fallbackSeconds
}

export function useCountdownTimer(initialSeconds: number = 60, storageKey?: string) {
  const [timerCount, setTimerCount] = useState(() =>
    readRemainingSeconds(storageKey, initialSeconds)
  )
  const [isResendActive, setIsResendActive] = useState(() => timerCount <= 0)

  useEffect(() => {
    if (timerCount <= 0) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsResendActive(true)
      return
    }

    setIsResendActive(false)
    const interval = setInterval(() => {
      if (storageKey) {
        const remaining = readRemainingSeconds(storageKey, 0)
        setTimerCount(remaining)
      } else {
        setTimerCount((prev) => Math.max(0, prev - 1))
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [timerCount, storageKey])

  const resetTimer = useCallback(
    (seconds: number = initialSeconds) => {
      if (storageKey) {
        try {
          sessionStorage.setItem(storageKey, String(Date.now() + seconds * 1000))
        } catch {
          // Ignore storage errors
        }
      }
      setTimerCount(seconds)
      setIsResendActive(seconds <= 0)
    },
    [initialSeconds, storageKey]
  )

  const formatTimer = () => {
    const min = Math.floor(timerCount / 60)
    const s = timerCount % 60
    return `${min.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`
  }

  return {
    timerCount,
    isResendActive,
    resetTimer,
    formatTimer: formatTimer(),
  }
}
