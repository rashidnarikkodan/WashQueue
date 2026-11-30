import { useCallback, useEffect, useRef } from "react"
import jsQR from "jsqr"
import { drawRotatedFrame, type CameraRotation } from "@/shared/utils/cameraFrame"

const SCAN_INTERVAL_MS = 150
const DUPLICATE_COOLDOWN_MS = 2500

export function parseQrContent(rawText: string): string {
  const trimmed = rawText.trim()
  if (!trimmed) return ""

  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    try {
      const url = new URL(trimmed)
      const tokenParam = url.searchParams.get("token") || url.searchParams.get("qrToken")
      const bookingIdParam = url.searchParams.get("bookingId") || url.searchParams.get("id")
      if (tokenParam) return tokenParam
      if (bookingIdParam) return bookingIdParam
    } catch {
      // Fall through to plain text parsing
    }
  }

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      const parsed = JSON.parse(trimmed)
      if (parsed.qrToken) return String(parsed.qrToken)
      if (parsed.token) return String(parsed.token)
      if (parsed.bookingId) return String(parsed.bookingId)
    } catch {
      // Fall through to plain text parsing
    }
  }

  return trimmed
}

function playScanBeep() {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = "sine"
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.1)

    gain.gain.setValueAtTime(0.15, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start()
    osc.stop(ctx.currentTime + 0.12)
  } catch {
    // Ignore Web Audio API errors
  }
}

export async function decodeQrFromFile(file: File): Promise<string | null> {
  const img = new Image()
  const objectUrl = URL.createObjectURL(file)
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve()
      img.onerror = () => reject(new Error("Failed to load image"))
      img.src = objectUrl
    })

    const canvas = document.createElement("canvas")
    canvas.width = img.naturalWidth || img.width
    canvas.height = img.naturalHeight || img.height
    const ctx = canvas.getContext("2d")
    if (!ctx) return null

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
    const code = jsQR(imageData.data, imageData.width, imageData.height, {
      inversionAttempts: "attemptBoth",
    })
    return code?.data ? parseQrContent(code.data) : null
  } finally {
    URL.revokeObjectURL(objectUrl)
  }
}

export interface UseQrScannerOptions {
  videoElement: HTMLVideoElement | null
  isActive: boolean
  rotation?: CameraRotation
  isPaused?: boolean
  onScanSuccess?: (decodedText: string) => void
}

/**
 * Consumes frames from a live `<video>` element and decodes QR codes with jsQR,
 * keeping scanning logic decoupled from camera stream lifecycle management.
 */
export function useQrScanner({
  videoElement,
  isActive,
  rotation = 0,
  isPaused = false,
  onScanSuccess,
}: UseQrScannerOptions) {
  const lastScannedTextRef = useRef<string>("")
  const lastScannedTimeRef = useRef<number>(0)

  const handleDecodedText = useCallback(
    (rawText: string) => {
      const parsedText = parseQrContent(rawText)
      if (!parsedText || isPaused || !onScanSuccess) return

      const now = Date.now()
      if (
        parsedText === lastScannedTextRef.current &&
        now - lastScannedTimeRef.current < DUPLICATE_COOLDOWN_MS
      ) {
        return
      }

      lastScannedTextRef.current = parsedText
      lastScannedTimeRef.current = now

      playScanBeep()
      try {
        if (navigator.vibrate) navigator.vibrate(80)
      } catch {
        // Ignore vibration errors
      }

      onScanSuccess(parsedText)
    },
    [isPaused, onScanSuccess]
  )

  useEffect(() => {
    if (!isActive || !videoElement || !onScanSuccess) return

    let animFrameId: number | null = null
    let cancelled = false
    let lastScanTime = 0

    const scanFrame = (timestamp: number) => {
      if (cancelled) return

      if (timestamp - lastScanTime >= SCAN_INTERVAL_MS) {
        lastScanTime = timestamp

        if (
          !isPaused &&
          videoElement.readyState === videoElement.HAVE_ENOUGH_DATA &&
          videoElement.videoWidth > 0
        ) {
          try {
            const canvas = drawRotatedFrame(
              videoElement,
              videoElement.videoWidth,
              videoElement.videoHeight,
              rotation
            )
            const ctx = canvas?.getContext("2d", { willReadFrequently: true })
            if (canvas && ctx) {
              const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
              let code = jsQR(imageData.data, imageData.width, imageData.height, {
                inversionAttempts: "attemptBoth",
              })

              // Fallback for mirrored QR codes (e.g., reflected or front-facing display)
              if (!code) {
                ctx.save()
                ctx.translate(canvas.width, 0)
                ctx.scale(-1, 1)
                ctx.drawImage(canvas, 0, 0)
                ctx.restore()
                const mirrored = ctx.getImageData(0, 0, canvas.width, canvas.height)
                code = jsQR(mirrored.data, mirrored.width, mirrored.height, {
                  inversionAttempts: "attemptBoth",
                })
              }

              if (code?.data) {
                handleDecodedText(code.data)
              }
            }
          } catch {
            // Ignore transient frame decode errors
          }
        }
      }

      if (!cancelled) {
        animFrameId = requestAnimationFrame(scanFrame)
      }
    }

    animFrameId = requestAnimationFrame(scanFrame)

    return () => {
      cancelled = true
      if (animFrameId !== null) {
        cancelAnimationFrame(animFrameId)
      }
    }
  }, [handleDecodedText, isActive, isPaused, onScanSuccess, rotation, videoElement])

  return { triggerDecodedText: handleDecodedText }
}
