import { useCallback, useEffect, useState } from "react"

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[]
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>
  prompt(): Promise<void>
}

export type PwaInstallMode = "installed" | "native" | "ios-safari" | "unsupported"
export type PwaPromptOutcome = "accepted" | "dismissed" | null

let globalDeferredPrompt: BeforeInstallPromptEvent | null = null
const promptListeners = new Set<(event: BeforeInstallPromptEvent | null) => void>()

function notifyPromptListeners(event: BeforeInstallPromptEvent | null) {
  globalDeferredPrompt = event
  promptListeners.forEach((listener) => listener(event))
}

if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault()
    notifyPromptListeners(event as BeforeInstallPromptEvent)
  })

  window.addEventListener("appinstalled", () => {
    notifyPromptListeners(null)
  })
}

function checkIsStandalone(): boolean {
  if (typeof window === "undefined") return false
  const isStandaloneMedia = window.matchMedia?.("(display-mode: standalone)")?.matches ?? false
  const isIosStandalone =
    (window.navigator as Navigator & { standalone?: boolean }).standalone === true
  return isStandaloneMedia || isIosStandalone
}

function detectIosDevice(): { isIos: boolean; isIosSafari: boolean } {
  if (typeof window === "undefined") {
    return { isIos: false, isIosSafari: false }
  }
  const ua = window.navigator.userAgent
  const isIos =
    /iphone|ipad|ipod/i.test(ua) ||
    (window.navigator.platform === "MacIntel" && window.navigator.maxTouchPoints > 1)
  const isSafari = /safari/i.test(ua) && !/crios|fxios|edgios|opios|duckduckgo/i.test(ua)
  return { isIos, isIosSafari: isIos && isSafari }
}

export interface UsePwaInstallResult {
  installMode: PwaInstallMode
  isIos: boolean
  isInstalled: boolean
  isPrompting: boolean
  promptOutcome: PwaPromptOutcome
  promptInstall: () => Promise<"accepted" | "dismissed" | "unavailable">
}

/**
 * Manages PWA installation state across Chromium (`beforeinstallprompt`),
 * iOS Safari, standalone installed mode, and unsupported browsers.
 */
export function usePwaInstall(): UsePwaInstallResult {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => globalDeferredPrompt
  )
  const [isInstalled, setIsInstalled] = useState<boolean>(() => checkIsStandalone())
  const [isPrompting, setIsPrompting] = useState<boolean>(false)
  const [promptOutcome, setPromptOutcome] = useState<PwaPromptOutcome>(null)

  const { isIos, isIosSafari } = detectIosDevice()

  useEffect(() => {
    const listener = (event: BeforeInstallPromptEvent | null) => {
      setDeferredPrompt(event)
    }
    promptListeners.add(listener)

    const mediaQuery = window.matchMedia?.("(display-mode: standalone)")
    const handleDisplayModeChange = () => {
      setIsInstalled(checkIsStandalone())
    }
    const handleAppInstalled = () => {
      setIsInstalled(true)
      setPromptOutcome("accepted")
      notifyPromptListeners(null)
    }

    mediaQuery?.addEventListener?.("change", handleDisplayModeChange)
    window.addEventListener("appinstalled", handleAppInstalled)

    return () => {
      promptListeners.delete(listener)
      mediaQuery?.removeEventListener?.("change", handleDisplayModeChange)
      window.removeEventListener("appinstalled", handleAppInstalled)
    }
  }, [])

  const promptInstall = useCallback(async (): Promise<"accepted" | "dismissed" | "unavailable"> => {
    if (!deferredPrompt) return "unavailable"

    setIsPrompting(true)
    try {
      await deferredPrompt.prompt()
      const { outcome } = await deferredPrompt.userChoice
      setPromptOutcome(outcome)
      notifyPromptListeners(null)
      if (outcome === "accepted") {
        setIsInstalled(true)
      }
      return outcome
    } catch {
      return "unavailable"
    } finally {
      setIsPrompting(false)
    }
  }, [deferredPrompt])

  const installMode: PwaInstallMode = isInstalled
    ? "installed"
    : deferredPrompt
      ? "native"
      : isIosSafari
        ? "ios-safari"
        : "unsupported"

  return {
    installMode,
    isIos,
    isInstalled,
    isPrompting,
    promptOutcome,
    promptInstall,
  }
}
