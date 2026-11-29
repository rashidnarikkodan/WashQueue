import { create } from "zustand"
import { toast } from "sonner"
import { useAuthStore } from "../../auth/store/auth.store"
import { getErrorMessage } from "../../../shared/utils/error"
import { ownerApi, type OnboardingDetails } from "@/shared/apis/owner.api"

interface OwnerStore {
  isLoading: boolean
  isFetchingStatus: boolean
  onboardingStep: number
  onboardingDetails: OnboardingDetails
  isSubmitted: boolean

  fetchOnboardingStatus: () => Promise<void>
  setOnboardingStep: (step: number) => void
  submitOnboarding: (formData: FormData) => Promise<boolean>
}

export const useOwnerStore = create<OwnerStore>((set) => ({
  isLoading: false,
  isFetchingStatus: true,
  onboardingStep: 1,
  onboardingDetails: {},
  isSubmitted: false,

  setOnboardingStep: (step) => set({ onboardingStep: step }),

  fetchOnboardingStatus: async () => {
    set({ isFetchingStatus: true })
    try {
      const status = await ownerApi.getOnboardingStatus()
      const currentUser = useAuthStore.getState().user
      if (currentUser) {
        const updatedUser = {
          ...currentUser,
          onboardingStep: status.step,
          onboardingDetails: status.details,
        }
        useAuthStore.setState({ user: updatedUser })
        localStorage.setItem("wq_user", JSON.stringify(updatedUser))
      }
      set({
        onboardingStep: status.step,
        onboardingDetails: status.details,
        isSubmitted: status.isSubmitted,
        isFetchingStatus: false,
      })
    } catch {
      set({ isFetchingStatus: false })
    }
  },

  submitOnboarding: async (formData) => {
    set({ isLoading: true })
    try {
      const result = await ownerApi.submitOnboarding(formData)
      toast.success(result.message || "Application submitted successfully!")
      await useAuthStore.getState().refreshUser()
      set({ isLoading: false, isSubmitted: true })
      return true
    } catch (error: unknown) {
      toast.error(getErrorMessage(error, "Failed to submit application."))
      set({ isLoading: false })
      return false
    }
  },
}))
