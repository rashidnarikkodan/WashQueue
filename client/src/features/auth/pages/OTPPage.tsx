import { useEffect, useState, useRef, useCallback } from "react"
import { Link, useNavigate } from "react-router-dom"
import { Check, ArrowLeft, AlertCircle } from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import Loading from "../../../shared/components/ui/Loading"
import { useAuthStore } from "../store/auth.store"
import { useAuthFormStore } from "../store/auth-form.store"
import { toast } from "sonner"
import OtpInput from "../../../shared/components/form/OtpInput"
import { useCountdownTimer } from "../../../shared/hooks/useCountdownTimer"
import {
  clearVerificationContext,
  getVerificationContext,
  OTP_RESEND_STORAGE_KEY,
} from "../utils/verification-storage"

export default function OTPPage() {
  const navigate = useNavigate()
  const { verifyOTP, resendOTP, user, tempUser } = useAuthStore(
    useShallow((s) => ({
      verifyOTP: s.verifyOTP,
      resendOTP: s.resendOTP,
      user: s.user,
      tempUser: s.tempUser,
    }))
  )
  const { otpDigits, setOtpDigits, resetForm } = useAuthFormStore(
    useShallow((s) => ({
      otpDigits: s.otpDigits,
      setOtpDigits: s.setOtpDigits,
      resetForm: s.resetForm,
    }))
  )

  const verificationContext = getVerificationContext()
  const email = tempUser?.email || verificationContext?.email || user?.email
  const isContextExpired = Boolean(verificationContext?.isExpired)

  const isVerifyingRef = useRef(false)
  // Avoid auto-submitting an already-entered 6-digit draft on remount/reload
  const initialCode = otpDigits.join("")
  const lastVerifiedCodeRef = useRef(initialCode.length === 6 ? initialCode : "")
  const [isVerifying, setIsVerifying] = useState(false)
  const [isResending, setIsResending] = useState(false)

  const { isResendActive, resetTimer, formatTimer } = useCountdownTimer(25, OTP_RESEND_STORAGE_KEY)

  const [isVerified, setIsVerified] = useState(false)

  const submitVerification = useCallback(
    async (code: string) => {
      if (isVerified || isVerifyingRef.current) return
      isVerifyingRef.current = true
      setIsVerifying(true)
      try {
        const success = await verifyOTP(code)
        if (success) {
          resetForm()
          setIsVerified(true)
          navigate("/setup-account")
        }
      } finally {
        isVerifyingRef.current = false
        setIsVerifying(false)
      }
    },
    [isVerified, verifyOTP, resetForm, navigate]
  )

  useEffect(() => {
    const code = otpDigits.join("")
    if (code.length < 6) {
      lastVerifiedCodeRef.current = ""
      return
    }
    if (
      email &&
      !isContextExpired &&
      code.length === 6 &&
      code !== lastVerifiedCodeRef.current &&
      !isVerified &&
      !isVerifyingRef.current
    ) {
      lastVerifiedCodeRef.current = code
      void submitVerification(code)
    }
  }, [otpDigits, email, isContextExpired, isVerified, submitVerification])

  const handleResend = async () => {
    if (!email) {
      toast.error("Verification email context not found. Please sign up again.")
      return
    }
    setIsResending(true)
    try {
      const success = await resendOTP(email)
      if (success) {
        lastVerifiedCodeRef.current = ""
        resetTimer(25)
        toast.success("A new verification code has been sent.")
      }
    } finally {
      setIsResending(false)
    }
  }

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault()
    const code = otpDigits.join("")
    if (code.length === 6) {
      lastVerifiedCodeRef.current = code
      await submitVerification(code)
    }
  }

  const handleCancelSignup = () => {
    resetForm()
    clearVerificationContext()
  }

  if (!email && !isVerified) {
    return (
      <div className="flex flex-col min-h-screen bg-background text-foreground p-8 relative overflow-hidden w-full transition-colors duration-300">
        <main className="grow flex items-center justify-center z-10 p-4">
          <div className="w-full max-w-md bg-card/60 backdrop-blur-md border border-border/80 rounded-2xl p-8 space-y-5 text-center shadow-xl">
            <div className="flex justify-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive border border-destructive/20">
                <AlertCircle className="h-7 w-7" />
              </div>
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-extrabold text-foreground">
                Verification Context Not Found
              </h2>
              <p className="text-sm text-muted-foreground">
                Please sign up again to receive a fresh verification code.
              </p>
            </div>
            <Link
              to="/signup"
              onClick={handleCancelSignup}
              className="inline-flex w-full items-center justify-center rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-3 px-6 text-sm transition-colors"
            >
              Back to Sign Up
            </Link>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground p-8 relative overflow-hidden w-full transition-colors duration-300">
      <main className="grow flex items-center justify-center z-10 p-4">
        {!isVerified ? (
          <div className="w-full max-w-xl space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300 flex flex-col">
            <Link
              to="/signup"
              onClick={handleCancelSignup}
              className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground hover:text-foreground transition-colors mb-4 self-start w-fit group"
            >
              <ArrowLeft className="h-4 w-4 group-hover:-translate-x-0.5 transition-transform" />
              Back to Sign Up
            </Link>
            <div className="text-center space-y-3">
              <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight leading-none bg-linear-to-r from-foreground via-foreground/90 to-foreground/50 bg-clip-text text-transparent">
                Confirm Email
              </h1>
              <p className="text-sm md:text-base text-muted-foreground max-w-md mx-auto leading-relaxed">
                Enter the 6-digit verification code sent to{" "}
                <strong className="text-foreground">{email}</strong>.
              </p>
              {isContextExpired && (
                <p className="text-xs font-semibold text-warning">
                  Your verification code may have expired. Request a new code below.
                </p>
              )}
            </div>

            <form onSubmit={handleVerify} className="space-y-8">
              <div className="flex justify-center">
                <OtpInput value={otpDigits} onChange={setOtpDigits} disabled={isVerifying} />
              </div>

              <div className="space-y-4 max-w-sm mx-auto">
                <button
                  type="submit"
                  disabled={otpDigits.join("").length < 6 || isVerifying}
                  className="w-full bg-primary hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed text-primary-foreground font-bold py-3.5 px-6 rounded-xl transition-all duration-200 shadow-lg shadow-primary/10 cursor-pointer text-sm flex items-center justify-center gap-2"
                >
                  {isVerifying ? (
                    <>
                      <Loading size="sm" />
                      Verifying...
                    </>
                  ) : (
                    "Verify Email"
                  )}
                </button>

                <div className="text-center space-y-1">
                  {!isResendActive ? (
                    <span className="text-xs text-muted-foreground block">
                      Resend available in {formatTimer}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={handleResend}
                      disabled={isResending}
                      className="text-xs font-bold text-primary hover:text-primary/90 transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5 justify-center mx-auto"
                    >
                      {isResending && <Loading size="sm" />}
                      Resend Code
                    </button>
                  )}
                </div>
              </div>
            </form>
          </div>
        ) : (
          <div className="w-full max-w-md bg-card/60 backdrop-blur-md border border-border/80 rounded-2xl p-8 space-y-6 text-center shadow-2xl animate-in zoom-in duration-300 z-20">
            <div className="flex justify-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold shadow-inner relative">
                <span className="absolute inset-0 rounded-full bg-emerald-500/10 animate-ping opacity-75"></span>
                <Check className="h-8 w-8 stroke-3 relative z-10" />
              </div>
            </div>

            <div className="space-y-2">
              <h2 className="text-2xl font-extrabold text-foreground tracking-tight">
                Email Verified
              </h2>
              <p className="text-sm text-muted-foreground">
                Your account setup is ready for role assignment.
              </p>
            </div>

            <button
              onClick={() => navigate("/setup-account")}
              className="w-full bg-linear-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-foreground font-bold py-3 px-6 rounded-xl transition-all duration-200 cursor-pointer text-sm"
            >
              Continue to Role Setup
            </button>
          </div>
        )}
      </main>
    </div>
  )
}
