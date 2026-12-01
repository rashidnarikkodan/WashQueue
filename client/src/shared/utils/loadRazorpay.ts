const RAZORPAY_SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js"

let loadPromise: Promise<boolean> | null = null

/**
 * Lazily injects the Razorpay Checkout SDK once, deduplicating concurrent calls
 * and allowing retries if a previous load attempt failed.
 */
export function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") {
    return Promise.resolve(false)
  }

  if (typeof window.Razorpay !== "undefined") {
    return Promise.resolve(true)
  }

  if (loadPromise) {
    return loadPromise
  }

  loadPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_SRC}"]`
    )

    if (existing) {
      existing.addEventListener("load", () => resolve(true), { once: true })
      existing.addEventListener(
        "error",
        () => {
          loadPromise = null
          existing.remove()
          resolve(false)
        },
        { once: true }
      )
      return
    }

    const script = document.createElement("script")
    script.src = RAZORPAY_SCRIPT_SRC
    script.async = true
    script.onload = () => resolve(true)
    script.onerror = () => {
      loadPromise = null
      script.remove()
      resolve(false)
    }
    document.body.appendChild(script)
  })

  return loadPromise
}
