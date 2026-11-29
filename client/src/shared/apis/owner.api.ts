import type { OnboardingStatus, OwnerProfile } from "../types/owner.types"
export * from "../types/owner.types"
import { api } from "../config/axios"
import { API_ROUTES } from "../constants/api.const"
import { cachedRequest, invalidateCache } from "@/shared/utils/requestCache"

export const ownerApi = {
  getOwnerProfile: async (): Promise<OwnerProfile | null> => {
    return cachedRequest(
      "owner:me",
      async () => {
        const response = await api.get<{ data: OwnerProfile }>(API_ROUTES.OWNER.ME, {
          skipToast: true,
        })
        return response.data.data || null
      },
      30_000
    )
  },

  getOnboardingStatus: async (): Promise<OnboardingStatus> => {
    return cachedRequest(
      "owner:onboarding-status",
      async () => {
        const response = await api.get(API_ROUTES.OWNER.ONBOARDING_STATUS, {
          skipToast: true,
        })
        return response.data.data
      },
      30_000
    )
  },

  submitOnboarding: async (formData: FormData): Promise<{ success: boolean; message: string }> => {
    const response = await api.post(API_ROUTES.OWNER.ONBOARDING_SUBMIT, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      skipToast: true,
    })
    invalidateCache("owner:")
    invalidateCache("users:me:profile")
    return response.data.data
  },

  updateOwnerProfile: async (formData: FormData): Promise<OwnerProfile> => {
    const response = await api.patch<{ data: OwnerProfile }>(API_ROUTES.OWNER.ME, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      skipToast: true,
    })
    invalidateCache("owner:")
    invalidateCache("users:me:profile")
    return response.data.data
  },

  approveOwner: async (
    id: string,
    isApproved: boolean,
    rejectionReason?: string
  ): Promise<{ success: boolean; data: unknown }> => {
    const response = await api.patch(
      API_ROUTES.OWNER.APPROVAL(id),
      { isApproved, rejectionReason },
      { skipToast: true }
    )
    return response.data
  },
}
