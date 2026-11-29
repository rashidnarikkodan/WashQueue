import { Navigate, useNavigate } from "react-router-dom"
import { useEffect, useState } from "react"
import { AlertTriangle } from "lucide-react"
import OnboardingForm from "../components/onboarding/OnboardingForm"
import { useAuthStore } from "../../auth/store/auth.store"
import { useOwnerStore } from "../store/owner.store"
import Loading from "../../../shared/components/ui/Loading"
import { APP_ROUTES } from "@/shared/constants/appRoutes.const"
import { ROLE, VIEW_MODE } from "../../../shared/constants/role.const"
import ConfirmationModal from "../../../shared/components/modals/ConfirmationModal"
import { ONBOARDING_STEPS } from "../config/stepper.config"
import { Stepper } from "@/shared/components/stepper"

export default function OwnerOnboarding() {
  const navigate = useNavigate()
  const { user, setActiveViewMode } = useAuthStore()
  const {
    isLoading,
    isFetchingStatus,
    onboardingStep,
    onboardingDetails,
    isSubmitted,
    fetchOnboardingStatus,
    setOnboardingStep,
    submitOnboarding,
  } = useOwnerStore()

  const [isCancelConfirmOpen, setIsCancelConfirmOpen] = useState(false)

  useEffect(() => {
    const hasCompleted =
      user && user.role === ROLE.OWNER && user.onboardingStep && user.onboardingStep >= 4
    if (!hasCompleted) {
      fetchOnboardingStatus()
    }
    return () => {
      useOwnerStore.setState({ isFetchingStatus: true })
      const state = useAuthStore.getState()
      if (
        state.user?.role !== ROLE.OWNER ||
        !state.user?.onboardingStep ||
        state.user.onboardingStep < 4
      ) {
        state.setActiveViewMode(VIEW_MODE.CUSTOMER)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (isSubmitted) {
      navigate(APP_ROUTES.OWNER.DASHBOARD)
    }
  }, [isSubmitted, navigate])

  if (user && user.role === ROLE.OWNER && user.onboardingStep && user.onboardingStep >= 4) {
    return <Navigate to={APP_ROUTES.OWNER.DASHBOARD} replace />
  }

  const handleSubmit = async (formData: FormData) => {
    const success = await submitOnboarding(formData)
    if (success) {
      try {
        localStorage.removeItem(`washqueue:owner-onboarding-draft:${user?.id || "anon"}`)
      } catch {
        // Ignore storage errors
      }
      navigate(APP_ROUTES.OWNER.DASHBOARD)
    }
  }

  const handleCancel = () => {
    setIsCancelConfirmOpen(true)
  }

  const handleConfirmCancel = () => {
    setIsCancelConfirmOpen(false)
    setActiveViewMode(VIEW_MODE.CUSTOMER)
    navigate("/")
  }

  if (isFetchingStatus) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loading size="lg" />
        <p className="text-sm text-muted-foreground font-medium animate-pulse">
          Loading your progress…
        </p>
      </div>
    )
  }

  return (
    <>
      <div className="w-full max-w-[1650px] mx-auto flex flex-col lg:flex-row items-center justify-center gap-6 lg:gap-16 px-4 py-8 sm:px-8">
        <Stepper
          steps={ONBOARDING_STEPS}
          currentStep={onboardingStep}
          heading="Become an Owner."
          description="Start accepting bookings for your car wash stations."
          footerNote="Application will be reviewed before activation."
        />

        <div className="grow max-w-6xl bg-transparent sm:bg-card border-0 sm:border border-border rounded-none sm:rounded-3xl p-4 sm:p-8 md:p-10 shadow-none sm:shadow-2xl relative z-10 w-full max-h-none sm:max-h-210 overflow-y-visible sm:overflow-y-auto scrollbar-thin scrollbar-thumb-border scrollbar-track-transparent">
          {onboardingDetails.rejectionReason && onboardingStep === 1 && (
            <div className="mb-6 p-4 border border-destructive/30 bg-destructive/10 rounded-2xl flex gap-3 text-left">
              <div className="w-8 h-8 rounded-full bg-destructive/15 border border-destructive/30 text-destructive flex items-center justify-center shrink-0">
                <AlertTriangle size={16} />
              </div>
              <div className="space-y-1">
                <h4 className="text-xs font-black text-destructive uppercase tracking-wider">
                  Application Update: Corrective Actions Required
                </h4>
                <p className="text-[11px] text-muted-foreground font-semibold leading-relaxed">
                  Your previous onboarding application was rejected by the administrator for the
                  following reason:
                </p>
                <div className="mt-2 text-xs font-bold text-foreground border-l-2 border-destructive pl-3 italic">
                  "{onboardingDetails.rejectionReason}"
                </div>
                <p className="mt-2 text-[10px] text-muted-foreground font-bold">
                  Please review and correct your details before resubmitting.
                </p>
              </div>
            </div>
          )}

          <OnboardingForm
            step={onboardingStep}
            savedDetails={onboardingDetails}
            onStepChange={setOnboardingStep}
            onSubmit={handleSubmit}
            onCancel={handleCancel}
            isLoading={isLoading}
          />
        </div>
      </div>

      <ConfirmationModal
        isOpen={isCancelConfirmOpen}
        onClose={() => setIsCancelConfirmOpen(false)}
        onConfirm={handleConfirmCancel}
        title="Exit Owner Onboarding?"
        message="Are you sure you want to cancel setup? Any unsaved progress on this step will be lost."
        confirmText="Exit Setup"
        cancelText="Stay Here"
        confirmVariant="danger"
      />
    </>
  )
}
