export interface OnboardingDetails {
  fullName?: string
  phone?: string
  whatsapp?: string
  businessName?: string
  gstNumber?: string
  idProofType?: string
  idProofUrl?: string
  businessLicenseUrl?: string
  gstCertificateUrl?: string
  accountHolderName?: string
  bankName?: string
  accountNumber?: string
  ifscCode?: string
  bankProofUrl?: string
  rejectionReason?: string
}

export interface OnboardingStatus {
  step: number
  details: OnboardingDetails
  isSubmitted: boolean
}

export interface OwnerProfile {
  id: string
  userId: string
  legalFullName?: string
  businessName?: string
  gstNumber?: string
  whatsapp?: string
  businessEmail?: string
  phone?: string
  hasStation: boolean
  hasMobileService: boolean
  mobileActive: boolean
  isVerified: boolean
  isManager: boolean
  verifiedAt?: string
  onboardingStep: number
  idProofType?: string
  idProofUrl?: string
  businessLicenseUrl?: string
  gstCertificateUrl?: string
  accountHolderName?: string
  bankName?: string
  accountNumber?: string
  ifscCode?: string
  bankProofUrl?: string
  payoutLinked: boolean
  rejectionReason?: string
  createdAt?: string
  updatedAt?: string
}
