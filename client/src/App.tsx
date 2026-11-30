import { RouterProvider } from "react-router-dom"
import { router } from "./app/routes"
import ThemeProvider from "./shared/providers/ThemeProvider"
import { Toaster } from "sonner"
import { useAuthStore } from "./features/auth/store/auth.store"
import { useEffect } from "react"
import { authApi } from "./shared/apis/auth.api"
import { TOASTER } from "./shared/constants/toaster.const"
import { RateExperienceModal } from "./features/review/components/RateExperienceModal"
import { AccentColorModal } from "./shared/components/modals/AccentColorModal"

function App() {
  useEffect(() => {
    authApi
      .me()
      .then((user) => {
        useAuthStore.setState({ user, isAuthenticated: true, isLoading: false })
      })
      .catch(() => {
        useAuthStore.setState({ isLoading: false })
      })
  }, [])

  return (
    <ThemeProvider>
      <RouterProvider router={router} />
      <RateExperienceModal />
      <AccentColorModal />
      <Toaster
        className="toaster group"
        position={TOASTER.POSITION}
        theme={TOASTER.THEME}
        duration={TOASTER.DURATION}
        gap={10}
        visibleToasts={4}
        closeButton
        toastOptions={{
          classNames: TOASTER.CLASS_NAMES,
        }}
      />
    </ThemeProvider>
  )
}

export default App
