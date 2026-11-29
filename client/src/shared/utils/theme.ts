import { themes, type ThemeKey } from "@/shared/constants/themes.const"

const ACCENT_THEME_STORAGE_KEY = "washqueue-accent-theme"
export const DEFAULT_ACCENT_THEME: ThemeKey = "orange"

export function isThemeKey(value: string): value is ThemeKey {
  return value in themes
}

export function getStoredTheme(): ThemeKey {
  try {
    const saved = localStorage.getItem(ACCENT_THEME_STORAGE_KEY)
    if (saved && isThemeKey(saved)) {
      return saved
    }
  } catch {
    // Ignore storage access errors
  }
  return DEFAULT_ACCENT_THEME
}

export function applyTheme(themeName: ThemeKey, isDark?: boolean) {
  const theme = themes[themeName]

  if (!theme) return

  const root = document.documentElement
  const darkActive = isDark ?? root.classList.contains("dark")
  const palette = darkActive ? theme.dark : theme.light

  root.style.setProperty("--primary", palette.primary)
  root.style.setProperty("--primary-foreground", palette.primaryForeground)
  root.style.setProperty("--background", palette.background)
  root.style.setProperty("--foreground", palette.foreground)
  root.style.setProperty("--card", palette.card)
  root.style.setProperty("--card-foreground", palette.cardForeground)
  root.style.setProperty("--muted", palette.muted)
  root.style.setProperty("--muted-foreground", palette.mutedForeground)
  root.style.setProperty("--border", palette.border)

  try {
    localStorage.setItem(ACCENT_THEME_STORAGE_KEY, themeName)
  } catch {
    // Ignore storage access errors
  }
}

export function initStoredTheme() {
  try {
    const saved = localStorage.getItem(ACCENT_THEME_STORAGE_KEY)
    if (saved && isThemeKey(saved)) {
      applyTheme(saved)
    }
  } catch {
    // Ignore storage access errors
  }
}
