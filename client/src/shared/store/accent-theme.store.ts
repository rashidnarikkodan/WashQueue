import { create } from "zustand"
import type { ThemeKey } from "@/shared/constants/themes.const"
import { applyTheme, getStoredTheme } from "@/shared/utils/theme"

interface AccentThemeState {
  accentTheme: ThemeKey
  isModalOpen: boolean
  setAccentTheme: (themeKey: ThemeKey) => void
  openModal: () => void
  closeModal: () => void
}

export const useAccentThemeStore = create<AccentThemeState>((set) => ({
  accentTheme: getStoredTheme(),
  isModalOpen: false,
  setAccentTheme: (themeKey) => {
    applyTheme(themeKey)
    set({ accentTheme: themeKey })
  },
  openModal: () => set({ isModalOpen: true }),
  closeModal: () => set({ isModalOpen: false }),
}))
