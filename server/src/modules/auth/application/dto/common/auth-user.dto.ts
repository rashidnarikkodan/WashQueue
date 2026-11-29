import type { RoleType } from "@/shared/constants/role.constants"

export interface AuthUser {
  id: string
  name?: string
  email: string
  role: RoleType
  avatar?: string
  isNewUser?: boolean
  isVerified: boolean
  phone?: string
  walletBalance?: number
  onboardingStep?: number
  authProvider?: string
  ownerId?: string
  isManager?: boolean
  createdAt?: string
  updatedAt?: string
  lastLoginAt?: string
}

export interface AuthTokens {
  accessToken: string
  refreshToken: string
}

export interface AuthOutput {
  user: AuthUser
  tokens: AuthTokens
}
