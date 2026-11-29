import { ThemeProvider as NextThemeProvider } from "next-themes"
import { useEffect, type ReactNode } from "react"
import { initStoredTheme } from "@/shared/utils/theme"

interface Props {
  children: ReactNode
}

const ThemeProvider = ({ children }: Props) => {
  useEffect(() => {
    initStoredTheme()

    const observer = new MutationObserver(() => {
      initStoredTheme()
    })

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    })

    return () => observer.disconnect()
  }, [])

  return (
    <NextThemeProvider
      attribute={"class"}
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      {children}
    </NextThemeProvider>
  )
}

export default ThemeProvider
