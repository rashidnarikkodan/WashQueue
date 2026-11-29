import { api } from "@/shared/config/axios"
import { API_ROUTES } from "@/shared/constants/api.const"
import { handleApiError } from "@/shared/utils/handleApiError"
import { cachedRequest, invalidateCache } from "@/shared/utils/requestCache"
import type { GetUsersResponse, GetUsersFilters, User } from "@/features/users/types"
import type { ProfileStats, UserProfile } from "@/features/profile/types"

interface UserApiPayload {
  id?: string
  _id?: string
  name?: string
  email?: string
  role?: User["role"]
  phone?: string
  avatar?: string
  isBlocked?: boolean
  isVerified?: boolean
  bookmarks?: string[]
  createdAt?: string
  updatedAt?: string
  authProvider?: string
  lastLoginAt?: string
  onboardingStep?: number
  onboardingDetails?: Record<string, string | number | boolean | undefined | null>
  legalFullName?: string
  businessName?: string
  gstNumber?: string
  whatsapp?: string
  idProofType?: string
  idProofUrl?: string
  businessLicenseUrl?: string
  gstCertificateUrl?: string
  accountHolderName?: string
  accountNumber?: string
  bankName?: string
  bankProofUrl?: string
  ifscCode?: string
  rejectionReason?: string
}

interface UsersApiResponse {
  data?: {
    users?: UserApiPayload[]
    pagination?: GetUsersResponse["pagination"]
    stats?: GetUsersResponse["stats"]
  }
}

const toUser = (u?: UserApiPayload): User => {
  if (!u) throw new Error("User payload is missing")
  const id = u.id || u._id
  if (!id) throw new Error("User payload missing ID")

  return {
    id,
    name: u.name ?? "",
    email: u.email ?? "",
    role: u.role ?? "customer",
    phone: u.phone,
    avatar: u.avatar,
    isBlocked: typeof u.isBlocked === "boolean" ? u.isBlocked : false,
    isVerified: typeof u.isVerified === "boolean" ? u.isVerified : false,
    bookmarks: Array.isArray(u.bookmarks) ? u.bookmarks : [],
    createdAt: u.createdAt ?? new Date().toISOString(),
    updatedAt: u.updatedAt ?? new Date().toISOString(),
    authProvider: u.authProvider,
    lastLoginAt: u.lastLoginAt,
    onboardingStep: u.onboardingStep,
    rejectionReason: u.rejectionReason,
    onboardingDetails:
      u.onboardingDetails ??
      (u.legalFullName || u.businessName || u.idProofUrl
        ? {
            fullName: u.legalFullName,
            businessName: u.businessName,
            gstNumber: u.gstNumber,
            phone: u.phone,
            whatsapp: u.whatsapp,
            idProofType: u.idProofType,
            idProofUrl: u.idProofUrl,
            businessLicenseUrl: u.businessLicenseUrl,
            gstCertificateUrl: u.gstCertificateUrl,
            accountHolderName: u.accountHolderName,
            accountNumber: u.accountNumber,
            bankName: u.bankName,
            bankProofUrl: u.bankProofUrl,
            ifscCode: u.ifscCode,
            rejectionReason: u.rejectionReason,
          }
        : undefined),
  }
}

export const usersApi = {
  getUsers: async (filters: GetUsersFilters): Promise<GetUsersResponse> => {
    try {
      const params: Record<string, boolean | string | number> = {}

      if (filters.page) params.page = filters.page
      if (filters.limit) params.limit = filters.limit
      if (filters.search) params.search = filters.search
      if (filters.role && filters.role !== "all") params.role = filters.role

      if (typeof filters.isBlocked === "boolean") {
        params.isBlocked = filters.isBlocked ? "true" : "false"
      }
      if (typeof filters.isVerified === "boolean") {
        params.isVerified = filters.isVerified ? "true" : "false"
      }
      if (filters.approvalStatus && filters.approvalStatus !== "all") {
        params.approvalStatus = filters.approvalStatus
      }

      if (filters.sortBy) params.sortBy = filters.sortBy
      if (filters.sortOrder) params.sortOrder = filters.sortOrder

      const response = await api.get(API_ROUTES.USERS.ROOT, { params })
      const resJson = response.data as UsersApiResponse

      return {
        users: (resJson.data?.users ?? []).map((u) => toUser(u)),
        pagination: resJson.data?.pagination ?? {
          total: 0,
          page: 1,
          limit: 5,
          totalPages: 0,
          hasNextPage: false,
          hasPrevPage: false,
        },
        stats: resJson.data?.stats,
      }
    } catch (error: unknown) {
      handleApiError(error, "Failed to retrieve users")
    }
  },

  getUser: async (id: string): Promise<User> => {
    try {
      const response = await api.get(API_ROUTES.USERS.BY_ID(id))
      const resData = response.data as { data?: UserApiPayload }
      const u = resData.data

      return toUser(u)
    } catch (error: unknown) {
      handleApiError(error, "Failed to retrieve user details")
    }
  },

  updateUser: async (
    id: string,
    updates: Partial<User> & { avatarFile?: File | null; removeAvatar?: boolean }
  ): Promise<User> => {
    try {
      let payload: FormData | Partial<User> = updates
      let config: { headers?: Record<string, string>; skipToast: boolean } = { skipToast: true }

      if (updates.avatarFile || updates.removeAvatar) {
        const formData = new FormData()
        if (updates.name !== undefined) formData.append("name", updates.name)
        if (updates.phone !== undefined) formData.append("phone", updates.phone)
        if (updates.avatarFile) {
          formData.append("avatar", updates.avatarFile)
        } else if (updates.removeAvatar) {
          formData.append("removeAvatar", "true")
        }
        payload = formData
        config = { headers: { "Content-Type": "multipart/form-data" }, skipToast: true }
      }

      const response = await api.patch(API_ROUTES.USERS.BY_ID(id), payload, config)
      const resData = response.data as { data?: UserApiPayload }
      const u = resData.data
      invalidateCache("users:me:profile")
      invalidateCache("auth:me")

      return toUser(u)
    } catch (error: unknown) {
      handleApiError(error, "Failed to update user")
    }
  },

  getMyProfile: async (): Promise<{ profile: UserProfile; stats: ProfileStats }> => {
    return cachedRequest(
      "users:me:profile",
      async () => {
        try {
          const response = await api.get<{ data: { profile: UserProfile; stats: ProfileStats } }>(
            API_ROUTES.USERS.ME_PROFILE,
            { skipToast: true }
          )
          return response.data.data
        } catch (error: unknown) {
          return handleApiError(error, "Failed to load profile")
        }
      },
      20_000
    )
  },

  getBookmarks: async (): Promise<unknown[]> => {
    try {
      const response = await api.get(API_ROUTES.USERS.BOOKMARKS)
      const resData = response.data as { data?: unknown[] }
      return resData.data ?? []
    } catch (error: unknown) {
      handleApiError(error, "Failed to retrieve bookmarked stations")
    }
  },

  toggleBookmark: async (stationId: string): Promise<User> => {
    try {
      const response = await api.post(API_ROUTES.USERS.TOGGLE_BOOKMARK, { stationId })
      const resData = response.data as { data?: UserApiPayload }
      return toUser(resData.data)
    } catch (error: unknown) {
      handleApiError(error, "Failed to update bookmarks")
    }
  },

  exportUsers: async (filters?: GetUsersFilters): Promise<Blob> => {
    try {
      const params: Record<string, boolean | string | number> = {}
      if (filters?.search) params.search = filters.search
      if (filters?.role && filters.role !== "all") params.role = filters.role
      if (typeof filters?.isBlocked === "boolean") {
        params.isBlocked = filters.isBlocked ? "true" : "false"
      }

      const response = await api.get(API_ROUTES.USERS.EXPORT, {
        params,
        responseType: "blob",
      })
      return response.data as Blob
    } catch (error: unknown) {
      handleApiError(error, "Failed to export users data")
    }
  },
}
