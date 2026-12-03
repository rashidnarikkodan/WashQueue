import { useEffect, useRef } from "react"
import { getSocketClient } from "@/shared/services/socket.client"

interface UseSocketEventsOptions {
  enabled?: boolean
  debounceMs?: number
  onReconnect?: () => void
}

/**
 * Subscribes to a list of Socket.IO events on the shared client and coalesces
 * burst emissions from a single backend action into one callback invocation.
 */
export function useSocketEvents<TPayload extends Record<string, unknown> = Record<string, unknown>>(
  events: readonly string[],
  onEvent: (payload?: TPayload) => void,
  options: UseSocketEventsOptions = {}
): void {
  const { enabled = true, debounceMs = 100, onReconnect } = options
  const onEventRef = useRef(onEvent)
  const onReconnectRef = useRef(onReconnect)

  useEffect(() => {
    onEventRef.current = onEvent
  }, [onEvent])

  useEffect(() => {
    onReconnectRef.current = onReconnect
  }, [onReconnect])

  const eventsKey = events.join("|")

  useEffect(() => {
    if (!enabled || events.length === 0) return

    const socket = getSocketClient()
    let timer: ReturnType<typeof setTimeout> | null = null
    let mergedPayload: TPayload | undefined

    const handleEvent = (payload?: TPayload) => {
      if (payload && typeof payload === "object") {
        mergedPayload = { ...(mergedPayload ?? {}), ...payload } as TPayload
      }

      if (debounceMs <= 0) {
        const nextPayload = mergedPayload
        mergedPayload = undefined
        onEventRef.current(nextPayload)
        return
      }

      if (timer) clearTimeout(timer)
      timer = setTimeout(() => {
        const nextPayload = mergedPayload
        mergedPayload = undefined
        timer = null
        onEventRef.current(nextPayload)
      }, debounceMs)
    }

    const handleReconnect = () => {
      onReconnectRef.current?.()
    }

    events.forEach((evt) => socket.on(evt, handleEvent))
    if (onReconnectRef.current) {
      socket.on("reconnect", handleReconnect)
    }

    return () => {
      if (timer) clearTimeout(timer)
      events.forEach((evt) => socket.off(evt, handleEvent))
      socket.off("reconnect", handleReconnect)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, debounceMs, eventsKey])
}
