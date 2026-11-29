import { create } from "zustand"
import { toast } from "sonner"
import { authApi } from "../../../shared/apis/auth.api"
import { registerAuthFailureHandler } from "../../../shared/config/axios"
import type { ViewModeType } from "../../../shared/constants/role.const"
import { ROLE, VIEW_MODE } from "../../../shared/constants/role.const"
import { getErrorMessage } from "../../../shared/utils/error"
import { invalidateCache } from "../../../shared/utils/requestCache"
import { useNotificationStore } from "@/features/notification/store/notification.store"
import {
  clearVerificationContext,
  getVerificationContext,
  refreshVerificationExpiry,
  saveVerificationContext,
} from "../utils/verification-storage"
import type { AuthUser } from "../types"

interface AuthStore {
  user: AuthUser | null
  isAuthenticated: boolean
  isLoading: boolean
  tempUser: { name: string; email: string } | null
  activeViewMode: ViewModeType
  setActiveViewMode: (mode: ViewModeType) => void
  login: (email: string, password: string) => Promise<boolean>
  loginWithGoogle: (token: string) => Promise<boolean>
  signup: (name: string, email: string, password: string) => Promise<boolean>
  verifyOTP: (code: string) => Promise<boolean>
  logout: () => void
  forgotPassword: (email: string) => Promise<boolean>
  resetPassword: (email: string, code: string, newPassword: string) => Promise<boolean>
  resendOTP: (email: string) => Promise<boolean>
  refreshUser: () => Promise<void>
}

const resolveViewModeForUser = (
  user: AuthUser | null,
  currentMode?: string | null
): ViewModeType => {
  if (!user) return VIEW_MODE.CUSTOMER
  if (user.role === ROLE.OWNER && user.onboardingStep && user.onboardingStep >= 4) {
    return (currentMode as ViewModeType) || VIEW_MODE.OWNER
  }
  if (user.role === ROLE.MANAGER) {
    return (currentMode as ViewModeType) || VIEW_MODE.MANAGER
  }
  return VIEW_MODE.CUSTOMER
}

const getInitialState = (): {
  user: AuthUser | null
  isAuthenticated: boolean
  activeViewMode: ViewModeType
} => {
  try {
    const storedUser = localStorage.getItem("wq_user")
    const storedAuth = localStorage.getItem("wq_auth")
    const storedViewMode = localStorage.getItem("wq_view_mode")
    if (storedUser && storedAuth === "true") {
      const parsedUser = JSON.parse(storedUser)
      return {
        user: parsedUser,
        isAuthenticated: true,
        activeViewMode: resolveViewModeForUser(parsedUser, storedViewMode),
      }
    }
  } catch (e) {
    console.error("Failed to load stored auth state:", e)
  }
  return {
    user: null,
    isAuthenticated: false,
    activeViewMode: VIEW_MODE.CUSTOMER,
  }
}

const initialState = getInitialState()
let inFlightOtpVerify: { code: string; promise: Promise<boolean> } | null = null

export const useAuthStore = create<AuthStore>((set, get) => ({
  user: initialState.user,
  isAuthenticated: initialState.isAuthenticated,
  isLoading: true,
  tempUser: null,
  activeViewMode: initialState.activeViewMode,

  setActiveViewMode: (mode) => {
    set({ activeViewMode: mode })
    localStorage.setItem("wq_view_mode", mode)
  },

  login: async (email, password) => {
    set({ isLoading: true })

    try {
      const user = await authApi.login(email, password)
      const resolvedMode = resolveViewModeForUser(user)

      set({
        user,
        isAuthenticated: true,
        isLoading: false,
        activeViewMode: resolvedMode,
      })
      localStorage.setItem("wq_user", JSON.stringify(user))
      localStorage.setItem("wq_auth", "true")
      localStorage.setItem("wq_view_mode", resolvedMode)
      toast.success(`Welcome back, ${user.name}!`)
      return true
    } catch (e: unknown) {
      toast.error(getErrorMessage(e, "Login failed"))
      set({ isLoading: false })
      return false
    }
  },

  loginWithGoogle: async (token) => {
    set({ isLoading: true })

    try {
      const loggedInUser = await authApi.loginWithGoogle(token)
      const resolvedMode = resolveViewModeForUser(loggedInUser)

      set({
        user: loggedInUser,
        isAuthenticated: true,
        isLoading: false,
        activeViewMode: resolvedMode,
      })

      localStorage.setItem("wq_user", JSON.stringify(loggedInUser))
      localStorage.setItem("wq_auth", "true")
      localStorage.setItem("wq_view_mode", resolvedMode)
      toast.success(`Welcome back, ${loggedInUser.name}!`)
      return true
    } catch (e: unknown) {
      toast.error(getErrorMessage(e, "Google sign-in failed"))
      set({ isLoading: false })
      return false
    }
  },

  signup: async (name, email, password) => {
    set({ isLoading: true })

    try {
      await authApi.signup(name, email, password)
      set({
        tempUser: { name, email },
        isLoading: false,
      })
      saveVerificationContext({ email, name })
      toast.success("Verification OTP code sent successfully!")
      return true
    } catch (e: unknown) {
      toast.error(getErrorMessage(e, "Registration failed"))
      set({ isLoading: false })
      return false
    }
  },

  verifyOTP: async (code) => {
    if (inFlightOtpVerify && inFlightOtpVerify.code === code) {
      return inFlightOtpVerify.promise
    }
    if (inFlightOtpVerify) {
      return false
    }

    const context = getVerificationContext()
    const email = get().tempUser?.email || context?.email || get().user?.email
    if (!email) {
      toast.error("Verification email context not found. Please sign up again.")
      set({ isLoading: false })
      return false
    }

    if (context?.isExpired) {
      toast.error("Your verification code has expired. Please request a new code.")
      set({ isLoading: false })
      return false
    }

    const run = (async () => {
      set({ isLoading: true })
      try {
        const user = await authApi.verifyOTP(email, code)
        if (user) {
          const resolvedMode = resolveViewModeForUser(user)
          set({
            user,
            isAuthenticated: true,
            isLoading: false,
            tempUser: null,
            activeViewMode: resolvedMode,
          })
          localStorage.setItem("wq_user", JSON.stringify(user))
          localStorage.setItem("wq_auth", "true")
          localStorage.setItem("wq_view_mode", resolvedMode)
          clearVerificationContext()
          return true
        }
        set({ isLoading: false })
        return false
      } catch (e: unknown) {
        toast.error(getErrorMessage(e, "OTP verification failed"))
        set({ isLoading: false })
        return false
      } finally {
        inFlightOtpVerify = null
      }
    })()

    inFlightOtpVerify = { code, promise: run }
    return run
  },

  logout: async () => {
    try {
      await authApi.logout()
    } catch {
      // Ignore errors on logout endpoint and proceed with clearing local session
    } finally {
      set({
        user: null,
        isAuthenticated: false,
        activeViewMode: VIEW_MODE.CUSTOMER,
      })
      invalidateCache()
      useNotificationStore.getState().resetNotifications()
      localStorage.removeItem("wq_user")
      localStorage.removeItem("wq_auth")
      localStorage.removeItem("wq_token")
      localStorage.removeItem("wq_temp_email")
      localStorage.removeItem("wq_reset_email")
      localStorage.removeItem("wq_view_mode")
      toast.info("Logged out successfully.")
    }
  },

  forgotPassword: async (email) => {
    set({ isLoading: true })
    try {
      await authApi.forgotPassword(email)
      set({ isLoading: false })
      localStorage.setItem("wq_reset_email", email)
      return true
    } catch (e: unknown) {
      toast.error(getErrorMessage(e, "Failed to send verification code"))
      set({ isLoading: false })
      return false
    }
  },

  resetPassword: async (email, code, newPassword) => {
    set({ isLoading: true })
    try {
      await authApi.resetPassword(email, code, newPassword)
      set({ isLoading: false })
      localStorage.removeItem("wq_reset_email")
      return true
    } catch (e: unknown) {
      toast.error(getErrorMessage(e, "Failed to reset password"))
      set({ isLoading: false })
      return false
    }
  },

  resendOTP: async (email) => {
    try {
      await authApi.resendOTP(email)
      refreshVerificationExpiry()
      return true
    } catch (e: unknown) {
      toast.error(getErrorMessage(e, "Failed to resend verification code"))
      return false
    }
  },

  refreshUser: async () => {
    try {
      const user = await authApi.me()
      const currentMode = get().activeViewMode
      const resolvedMode = resolveViewModeForUser(user, currentMode)
      set({ user, isAuthenticated: true, activeViewMode: resolvedMode })
      localStorage.setItem("wq_user", JSON.stringify(user))
      localStorage.setItem("wq_auth", "true")
      localStorage.setItem("wq_view_mode", resolvedMode)
    } catch (e) {
      console.error("Failed to refresh user session:", e)
    }
  },
}))

registerAuthFailureHandler((msg) => {
  useAuthStore.setState({
    user: null,
    isAuthenticated: false,
    activeViewMode: VIEW_MODE.CUSTOMER,
  })
  localStorage.removeItem("wq_user")
  localStorage.removeItem("wq_auth")
  localStorage.removeItem("wq_view_mode")
  localStorage.removeItem("wq_token")
  localStorage.removeItem("wq_reset_email")
  if (msg && (msg.includes("suspended") || msg.includes("blocked"))) {
    toast.error(msg, { id: "suspension-toast" })
  }
})
