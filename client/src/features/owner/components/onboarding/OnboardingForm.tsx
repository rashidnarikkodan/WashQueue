import { useState, useEffect } from "react"
import { useAuthStore } from "../../../auth/store/auth.store"
import type { OnboardingDetails } from "@/shared/apis/owner.api"
import { step1Schema, step2Schema } from "../../schemas/owner.schema"
import OwnerKYCStep from "./OwnerKYCStep"
import PayoutStep from "./PayoutStep"
import ReviewSubmitStep from "./ReviewSubmitStep"

interface OnboardingFormProps {
  step: number
  savedDetails: OnboardingDetails
  isEditMode?: boolean
  onStepChange: (step: number) => void
  onSubmit: (formData: FormData) => void
  onCancel: () => void
  isLoading?: boolean
}

function buildFormData(
  fields: Record<string, string | number | boolean | null | undefined>,
  files?: Record<string, File | null>
): FormData {
  const fd = new FormData()
  for (const [key, val] of Object.entries(fields)) {
    if (val !== undefined && val !== null) {
      if (typeof val === "boolean") {
        fd.append(key, val ? "true" : "false")
      } else {
        fd.append(key, String(val))
      }
    }
  }
  if (files) {
    for (const [key, file] of Object.entries(files)) {
      if (file) fd.append(key, file)
    }
  }
  return fd
}

export default function OnboardingForm({
  step,
  savedDetails,
  isEditMode = false,
  onStepChange,
  onSubmit,
  onCancel,
  isLoading = false,
}: OnboardingFormProps) {
  const { user } = useAuthStore()
  const draftStorageKey = `washqueue:owner-onboarding-draft:${user?.id || "anon"}`

  const [localStep, setLocalStep] = useState(step)

  const goToStep = (nextStep: number) => {
    setLocalStep(nextStep)
    onStepChange(nextStep)
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLocalStep(step)
  }, [step])

  const [formData, setFormData] = useState({
    fullName: savedDetails.fullName ?? "",
    phone: savedDetails.phone ?? "",
    whatsapp: savedDetails.whatsapp ?? "",
    businessName: savedDetails.businessName ?? "",
    gstNumber: savedDetails.gstNumber ?? "",
    idProofType: savedDetails.idProofType ?? "",
    accountHolderName: savedDetails.accountHolderName ?? "",
    bankName: savedDetails.bankName ?? "",
    accountNumber: savedDetails.accountNumber ?? "",
    ifscCode: savedDetails.ifscCode ?? "",
  })

  // Hydrate from localStorage draft (create mode only) if present, otherwise from savedDetails
  useEffect(() => {
    let draft: { step?: number; formData?: Partial<typeof formData> } | null = null
    if (!isEditMode) {
      try {
        const raw = localStorage.getItem(draftStorageKey)
        if (raw) draft = JSON.parse(raw)
      } catch {
        // Ignore malformed draft
      }
    }

    // eslint-disable-next-line react-hooks/set-state-in-effect
    setFormData({
      fullName: draft?.formData?.fullName ?? savedDetails.fullName ?? "",
      phone: draft?.formData?.phone ?? savedDetails.phone ?? "",
      whatsapp: draft?.formData?.whatsapp ?? savedDetails.whatsapp ?? "",
      businessName: draft?.formData?.businessName ?? savedDetails.businessName ?? "",
      gstNumber: draft?.formData?.gstNumber ?? savedDetails.gstNumber ?? "",
      idProofType: draft?.formData?.idProofType ?? savedDetails.idProofType ?? "",
      accountHolderName: draft?.formData?.accountHolderName ?? savedDetails.accountHolderName ?? "",
      bankName: draft?.formData?.bankName ?? savedDetails.bankName ?? "",
      accountNumber: draft?.formData?.accountNumber ?? savedDetails.accountNumber ?? "",
      ifscCode: draft?.formData?.ifscCode ?? savedDetails.ifscCode ?? "",
    })

    if (!isEditMode && draft?.step && draft.step >= 1 && draft.step <= 3) {
      setLocalStep(draft.step)
      onStepChange(draft.step)
    }
  }, [isEditMode, savedDetails, draftStorageKey, onStepChange])

  // Persist form progress locally on client (create mode only)
  useEffect(() => {
    if (isEditMode) return
    const hasAnyValue = Object.values(formData).some((v) => String(v).trim() !== "")
    if (!hasAnyValue) return
    try {
      localStorage.setItem(draftStorageKey, JSON.stringify({ step: localStep, formData }))
    } catch {
      // Ignore storage quota errors
    }
  }, [isEditMode, draftStorageKey, localStep, formData])

  const [idProofFile, setIdProofFile] = useState<File | null>(null)
  const [businessLicenseFile, setBusinessLicenseFile] = useState<File | null>(null)
  const [gstCertificateFile, setGstCertificateFile] = useState<File | null>(null)
  const [bankProofFile, setBankProofFile] = useState<File | null>(null)

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target
    setFormData((prev) => ({ ...prev, [name]: value }))
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev }
        delete next[name]
        return next
      })
    }
  }

  const handleIdProofChange = (file: File | null) => {
    setIdProofFile(file)
    if (fieldErrors.idProofFile) {
      setFieldErrors((prev) => {
        const next = { ...prev }
        delete next.idProofFile
        return next
      })
    }
  }

  const handleBankProofChange = (file: File | null) => {
    setBankProofFile(file)
    if (fieldErrors.bankProofFile) {
      setFieldErrors((prev) => {
        const next = { ...prev }
        delete next.bankProofFile
        return next
      })
    }
  }

  const handleContinueToStep2 = () => {
    const validationResult = step1Schema.safeParse({
      fullName: formData.fullName,
      phone: formData.phone,
      whatsapp: formData.whatsapp,
      businessName: formData.businessName,
      idProofType: formData.idProofType,
      gstNumber: formData.gstNumber,
    })

    const errors: Record<string, string> = {}
    if (!validationResult.success) {
      validationResult.error.issues.forEach((err) => {
        const path = err.path[0]
        if (path !== undefined) {
          errors[String(path)] = err.message
        }
      })
    }

    if (!idProofFile && !savedDetails.idProofUrl) {
      errors.idProofFile = "Identity verification document is required"
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    goToStep(2)
  }

  const handleContinueToStep3 = () => {
    const validationResult = step2Schema.safeParse({
      accountHolderName: formData.accountHolderName,
      bankName: formData.bankName,
      accountNumber: formData.accountNumber,
      ifscCode: formData.ifscCode,
    })

    const errors: Record<string, string> = {}
    if (!validationResult.success) {
      validationResult.error.issues.forEach((err) => {
        const path = err.path[0]
        if (path !== undefined) {
          errors[String(path)] = err.message
        }
      })
    }

    if (!bankProofFile && !savedDetails.bankProofUrl) {
      errors.bankProofFile = "Bank verification proof document is required"
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    goToStep(3)
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()

    if (!idProofFile && !savedDetails.idProofUrl) {
      setFieldErrors({ idProofFile: "Identity verification document is required" })
      goToStep(1)
      return
    }
    if (!bankProofFile && !savedDetails.bankProofUrl) {
      setFieldErrors({ bankProofFile: "Bank verification proof document is required" })
      goToStep(2)
      return
    }

    const fd = buildFormData(formData, {
      idProofFile,
      businessLicenseFile,
      gstCertificateFile,
      bankProofFile,
    })
    onSubmit(fd)
  }

  const activeStep = localStep

  return (
    <form onSubmit={handleSubmit} className="space-y-8 text-left">
      {activeStep === 1 && (
        <OwnerKYCStep
          formData={formData}
          fieldErrors={fieldErrors}
          onChange={handleChange}
          idProofFile={idProofFile}
          onIdProofChange={handleIdProofChange}
          businessLicenseFile={businessLicenseFile}
          onBusinessLicenseChange={setBusinessLicenseFile}
          gstCertificateFile={gstCertificateFile}
          onGstCertificateChange={setGstCertificateFile}
          savedDetails={savedDetails}
          onCancel={onCancel}
          onContinue={handleContinueToStep2}
          isLoading={isLoading}
        />
      )}

      {activeStep === 2 && (
        <PayoutStep
          formData={formData}
          fieldErrors={fieldErrors}
          onChange={handleChange}
          bankProofFile={bankProofFile}
          onBankProofChange={handleBankProofChange}
          savedDetails={savedDetails}
          onBack={() => goToStep(1)}
          onContinue={handleContinueToStep3}
          isLoading={isLoading}
        />
      )}

      {activeStep === 3 && (
        <ReviewSubmitStep
          formData={formData}
          savedDetails={savedDetails}
          userEmail={user?.email}
          idProofFile={idProofFile}
          bankProofFile={bankProofFile}
          businessLicenseFile={businessLicenseFile}
          gstCertificateFile={gstCertificateFile}
          isEditMode={isEditMode}
          onEditStep={(stepNum: number) => goToStep(stepNum)}
          onBack={() => goToStep(2)}
          isLoading={isLoading}
        />
      )}
    </form>
  )
}
