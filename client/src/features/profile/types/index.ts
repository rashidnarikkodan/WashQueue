export interface UserProfile {
  id: string
  name: string
  email: string
  phone?: string
  role: "customer" | "owner" | "manager" | "admin" | string
  avatar?: string
  isVerified: boolean
  createdAt: string
  updatedAt?: string
  lastLoginAt?: string
  authProvider?: string
  walletBalance?: number
  bio?: string
  emergencyContact?: string

  // Owner specific
  legalFullName?: string
  businessName?: string
  businessEmail?: string
  taxId?: string
  whatsapp?: string
  verifiedAt?: string
  isManager?: boolean
  idProofType?: string
  idProofUrl?: string
  businessLicenseUrl?: string
  gstCertificateUrl?: string
  accountHolderName?: string
  bankName?: string
  accountNumber?: string
  ifscCode?: string
  bankProofUrl?: string
  payoutAccount?: string
  payoutLinked?: boolean

  // Manager specific
  assignedStationId?: string
  assignedStationName?: string
  shiftSchedule?: string
  managerBadgeId?: string

  // Admin specific
  adminTier?: string
  department?: string
  securityClearance?: string
}

export interface UpdateProfileInput {
  name?: string
  phone?: string
  bio?: string
  emergencyContact?: string
  avatar?: string
  avatarFile?: File | null
  removeAvatar?: boolean

  // Owner fields
  businessName?: string
  businessEmail?: string
  taxId?: string
  whatsapp?: string
  businessDescription?: string

  // Manager fields
  assignedStationName?: string
  shiftSchedule?: string
  managerBadgeId?: string

  // Admin fields
  adminTier?: string
  department?: string
}

export interface ProfileStats {
  // Customer stats
  totalBookings: number
  favoriteStations: number
  vehiclesAdded: number

  // Owner stats
  activeStations?: number
  totalRevenueProcessed?: string
  activeStaff?: number

  // Manager stats
  todayQueuesHandled?: number
  inspectionsCompleted?: number

  // Admin stats
  systemUsersCount?: number
  platformStationsCount?: number
  openTicketsCount?: number
}

export interface ChangePasswordInput {
  currentPassword?: string
  newPassword: string
  confirmPassword: string
}
