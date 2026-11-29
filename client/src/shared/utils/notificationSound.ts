/**
 * Play a subtle two-tone chime using Web Audio API when a live notification arrives.
 * Fails silently if the browser blocks audio before user gesture.
 */
export function playNotificationSound(): void {
  if (typeof window === "undefined") return
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    const ctx = new AudioCtx()
    const now = ctx.currentTime

    const playTone = (freq: number, startOffset: number, duration: number) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "sine"
      osc.frequency.setValueAtTime(freq, now + startOffset)
      gain.gain.setValueAtTime(0.001, now + startOffset)
      gain.gain.exponentialRampToValueAtTime(0.12, now + startOffset + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + startOffset)
      osc.stop(now + startOffset + duration)
    }

    playTone(880, 0, 0.14)
    playTone(1174.66, 0.11, 0.2)

    setTimeout(() => {
      ctx.close().catch(() => {})
    }, 500)
  } catch {
    // Ignore autoplay / audio context errors
  }
}
