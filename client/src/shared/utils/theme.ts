import { themes, type ThemeKey } from "@/shared/constants/themes.const"

const ACCENT_THEME_STORAGE_KEY = "washqueue-accent-theme"
export const DEFAULT_ACCENT_THEME: ThemeKey = "violet"

function buildFaviconSvg(primaryRgb: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="256" height="256" role="img" aria-label="WashQueue Icon" style="--washqueue-bg: rgb(${primaryRgb});"><rect x="24" y="24" width="464" height="464" rx="116" ry="116" fill="var(--washqueue-bg)"/><g fill="#FFFFFF"><path d="M99 258 C99 182 142 166 256 166 C370 166 413 182 413 258 C413 274 410 288 405 294 C402 260 392 222 365 212 C336 202 176 202 147 212 C120 222 110 260 107 294 C102 288 99 274 99 258 Z"/><path fill-rule="evenodd" d="M172 256 C182 232 195 224 256 224 C317 224 330 232 340 256 C348 250 364 247 375 250 C382 252 380 264 370 268 C362 271 356 271 353 274 C378 281 397 294 397 312 C397 327 383 343 363 352 C340 335 316 334 286 346 C252 360 218 361 177 355 C224 342 256 318 296 312 C332 307 362 313 386 324 C368 302 332 294 294 301 C254 308 220 336 162 341 C132 343 115 327 115 311 C115 293 134 281 159 274 C156 271 150 271 142 268 C132 264 130 252 137 250 C148 247 164 250 172 256 Z M178 274 L334 277 C324 252 315 242 256 242 C197 242 188 252 178 274 Z"/></g></svg>`
}

function updateFaviconColor(primaryRgb: string) {
  if (!primaryRgb) return
  const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
  if (!link) return
  link.type = "image/svg+xml"
  link.href = `data:image/svg+xml,${encodeURIComponent(buildFaviconSvg(primaryRgb))}`
}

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
  updateFaviconColor(palette.primary)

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
      return
    }
  } catch {
    // Ignore storage access errors
  }
  const currentPrimary = getComputedStyle(document.documentElement)
    .getPropertyValue("--primary")
    .trim()
  updateFaviconColor(currentPrimary)
}
