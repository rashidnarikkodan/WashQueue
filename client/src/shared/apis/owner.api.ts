import type { OnboardingStatus } from "../types/owner.types"
export * from "../types/owner.types"
import { api } from "../config/axios"
import { API_ROUTES } from "../constants/api.const"
import { cachedRequest, invalidateCache } from "@/shared/utils/requestCache"

export const ownerApi = {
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

  saveOnboardingStep: async (step: number, formData: FormData): Promise<OnboardingStatus> => {
    formData.append("step", String(step))
    const response = await api.post(API_ROUTES.OWNER.ONBOARDING_STEP, formData, {
      headers: { "Content-Type": "multipart/form-data" },
      skipToast: true,
    })
    invalidateCache("owner:onboarding-status")
    return response.data.data
  },

  submitOnboarding: async (): Promise<{ success: boolean; message: string }> => {
    const response = await api.post(API_ROUTES.OWNER.ONBOARDING_SUBMIT, {}, { skipToast: true })
    invalidateCache("owner:onboarding-status")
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
