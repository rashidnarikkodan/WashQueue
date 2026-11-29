import { create } from "zustand"
import type { AuthFormStore, FormErrors } from "../types"
import { clearOtpDraft, getOtpDraft, saveOtpDraft } from "../utils/verification-storage"

export const useAuthFormStore = create<AuthFormStore>((set, get) => ({
  name: "",
  email: "",
  password: "",
  confirmPassword: "",
  otpDigits: getOtpDraft(),
  forgotEmail: "",
  errors: {},

  setField: (
    field: "name" | "email" | "password" | "confirmPassword" | "forgotEmail",
    value: string
  ) => set({ [field]: value }),

  setOtpDigit: (index: number, value: string) =>
    set((state: AuthFormStore) => {
      const nextDigits = [...state.otpDigits]
      nextDigits[index] = value
      saveOtpDraft(nextDigits)
      return { otpDigits: nextDigits }
    }),

  setOtpDigits: (digits: string[]) => {
    saveOtpDraft(digits)
    set({ otpDigits: digits })
  },

  setError: (field: keyof FormErrors, message: string) =>
    set((state: AuthFormStore) => ({
      errors: { ...state.errors, [field]: message },
    })),

  clearError: (field: keyof FormErrors) =>
    set((state: AuthFormStore) => {
      const nextErrors = { ...state.errors }
      delete nextErrors[field]
      return { errors: nextErrors }
    }),

  clearErrors: () => set({ errors: {} }),

  resetForm: () => {
    clearOtpDraft()
    set({
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      otpDigits: Array(6).fill(""),
      forgotEmail: "",
      errors: {},
    })
  },

  validateLogin: () => {
    const { email, password } = get()
    const errors: FormErrors = {}
    let isValid = true

    if (!email) {
      errors.email = "Email is required"
      isValid = false
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errors.email = "Please enter a valid email address"
      isValid = false
    }

    if (!password) {
      errors.password = "Password is required"
      isValid = false
    } else if (password.length < 8) {
      errors.password = "Password must be at least 8 characters"
      isValid = false
    }

    set({ errors })
    return isValid
  },

  validateSignup: () => {
    const { name, email, password, confirmPassword } = get()
    const errors: FormErrors = {}
    let isValid = true

    if (!name.trim()) {
      errors.name = "Name is required"
      isValid = false
    }

    if (!email) {
      errors.email = "Email is required"
      isValid = false
    } else if (!/\S+@\S+\.\S+/.test(email)) {
      errors.email = "Please enter a valid email address"
      isValid = false
    }

    if (!password) {
      errors.password = "Password is required"
      isValid = false
    } else if (password.length < 8) {
      errors.password = "Password must be at least 8 characters"
      isValid = false
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Please confirm your password"
      isValid = false
    } else if (confirmPassword !== password) {
      errors.confirmPassword = "Passwords do not match"
      isValid = false
    }

    set({ errors })
    return isValid
  },

  validateForgotPassword: () => {
    const { forgotEmail } = get()
    const errors: FormErrors = {}
    let isValid = true

    if (!forgotEmail) {
      errors.forgotEmail = "Email is required"
      isValid = false
    } else if (!/\S+@\S+\.\S+/.test(forgotEmail)) {
      errors.forgotEmail = "Please enter a valid email address"
      isValid = false
    }

    set({ errors })
    return isValid
  },
}))
