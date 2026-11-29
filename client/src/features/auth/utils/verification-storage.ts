const VERIFICATION_CONTEXT_KEY = "wq_signup_verification"
const OTP_DRAFT_KEY = "wq_otp_draft"
export const OTP_RESEND_STORAGE_KEY = "wq_otp_resend_until"

const OTP_EXPIRY_MS = 5 * 60 * 1000

export interface SignupVerificationContext {
  email: string
  name?: string
  expiresAt: number
}

export function saveVerificationContext(data: { email: string; name?: string }): void {
  const payload: SignupVerificationContext = {
    email: data.email,
    name: data.name,
    expiresAt: Date.now() + OTP_EXPIRY_MS,
  }
  try {
    sessionStorage.setItem(VERIFICATION_CONTEXT_KEY, JSON.stringify(payload))
    // Clean up legacy localStorage key if present
    localStorage.removeItem("wq_temp_email")
  } catch {
    // Ignore storage quota/access errors
  }
}

export function getVerificationContext():
  (SignupVerificationContext & { isExpired: boolean }) | null {
  try {
    const raw = sessionStorage.getItem(VERIFICATION_CONTEXT_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as SignupVerificationContext
      if (parsed?.email) {
        return {
          ...parsed,
          isExpired: typeof parsed.expiresAt === "number" ? Date.now() > parsed.expiresAt : false,
        }
      }
    }

    const legacyEmail = localStorage.getItem("wq_temp_email")
    if (legacyEmail) {
      return {
        email: legacyEmail,
        expiresAt: Date.now() + OTP_EXPIRY_MS,
        isExpired: false,
      }
    }
  } catch {
    // Ignore storage/parse errors
  }
  return null
}

export function refreshVerificationExpiry(): void {
  const current = getVerificationContext()
  if (!current) return
  saveVerificationContext({ email: current.email, name: current.name })
}

export function saveOtpDraft(digits: string[]): void {
  try {
    sessionStorage.setItem(OTP_DRAFT_KEY, JSON.stringify(digits.slice(0, 6)))
  } catch {
    // Ignore storage errors
  }
}

export function getOtpDraft(): string[] {
  try {
    const raw = sessionStorage.getItem(OTP_DRAFT_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed) && parsed.length === 6) {
        return parsed.map((d) => (typeof d === "string" ? d : ""))
      }
    }
  } catch {
    // Ignore storage/parse errors
  }
  return Array(6).fill("")
}

export function clearOtpDraft(): void {
  try {
    sessionStorage.removeItem(OTP_DRAFT_KEY)
  } catch {
    // Ignore storage errors
  }
}

export function clearVerificationContext(): void {
  try {
    sessionStorage.removeItem(VERIFICATION_CONTEXT_KEY)
    sessionStorage.removeItem(OTP_DRAFT_KEY)
    sessionStorage.removeItem(OTP_RESEND_STORAGE_KEY)
    localStorage.removeItem("wq_temp_email")
  } catch {
    // Ignore storage errors
  }
}
