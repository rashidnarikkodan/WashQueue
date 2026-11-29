import { ArrowLeft, Send, Check, ShieldCheck } from "lucide-react"
import Loading from "../../../../shared/components/ui/Loading"
import OnboardingDetailsSummary from "../../../users/components/ui/OnboardingDetailsSummary"
import type { OnboardingDetails } from "@/shared/apis/owner.api"

interface ReviewSubmitStepProps {
  formData: Record<string, unknown>
  savedDetails: OnboardingDetails
  userEmail?: string
  idProofFile: File | null
  bankProofFile: File | null
  businessLicenseFile: File | null
  gstCertificateFile: File | null
  isEditMode?: boolean
  onEditStep: (step: number) => void
  onBack: () => void
  isLoading: boolean
}

export default function ReviewSubmitStep({
  formData,
  savedDetails,
  userEmail,
  idProofFile,
  bankProofFile,
  businessLicenseFile,
  gstCertificateFile,
  isEditMode = false,
  onEditStep,
  onBack,
  isLoading,
}: ReviewSubmitStepProps) {
  const mergedDetails = { ...savedDetails, ...formData }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      <div className="space-y-1">
        <span className="text-[10px] sm:text-xs font-bold text-primary tracking-widest uppercase block">
          STEP 3 OF 3
        </span>
        <h2 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
          Review &amp; Submit
        </h2>
        <p className="text-xs sm:text-sm text-muted-foreground font-medium">
          Please review all details carefully before submitting your owner application.
        </p>
      </div>

      <div className="border-t border-border" />

      <div className="flex items-center gap-4 p-4 border border-primary/20 bg-primary/10 rounded-2xl">
        <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground shrink-0">
          <Check size={14} strokeWidth={3} />
        </div>
        <div className="space-y-0.5 text-left">
          <h4 className="text-xs font-bold text-foreground">
            Once submitted, your application will be reviewed within 1–2 business days.
          </h4>
          <p className="text-[10px] text-muted-foreground font-medium">
            We will notify you via email and in-app updates.
          </p>
        </div>
      </div>

      <OnboardingDetailsSummary
        details={mergedDetails}
        email={userEmail}
        idProofFile={idProofFile}
        bankProofFile={bankProofFile}
        businessLicenseFile={businessLicenseFile}
        gstCertificateFile={gstCertificateFile}
        onEditStep={onEditStep}
      />

      <div className="border-t border-border/60" />

      <div className="flex items-center justify-between p-4 border border-success/20 bg-success/5 rounded-2xl">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 rounded-lg bg-success/10 text-success flex items-center justify-center shrink-0">
            <ShieldCheck size={16} />
          </div>
          <div className="space-y-0.5 text-left text-xs">
            <h4 className="font-bold text-foreground">Your information is secure and encrypted.</h4>
            <p className="text-[10px] text-muted-foreground">
              WashQueue never shares your personal or banking details publicly.
            </p>
          </div>
        </div>
        <div className="hidden sm:inline-flex items-center gap-1.5 bg-success/10 text-success border border-success/20 px-3 py-1 rounded-full text-[9px] font-black tracking-wider uppercase">
          Bank-grade security
        </div>
      </div>

      <div className="border-t border-border pt-6 flex justify-between items-center select-none">
        <button
          type="button"
          disabled={isLoading}
          onClick={onBack}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-border hover:bg-muted text-muted-foreground hover:text-foreground text-sm font-bold transition-all cursor-pointer disabled:opacity-50"
        >
          <ArrowLeft size={16} />
          <span>Back to Payout</span>
        </button>

        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/95 font-extrabold text-xs tracking-wider transition-all cursor-pointer shadow-lg shadow-primary/10 disabled:opacity-50"
        >
          {isLoading ? (
            <Loading size="sm" />
          ) : (
            <>
              <Send size={13} />
              <span>{isEditMode ? "Save Changes" : "Submit Application"}</span>
            </>
          )}
        </button>
      </div>
    </div>
  )
}
