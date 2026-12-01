import { lazy, Suspense, useEffect } from "react"
import { RouterProvider } from "react-router-dom"
import { router } from "./app/routes"
import ThemeProvider from "./shared/providers/ThemeProvider"
import { Toaster } from "sonner"
import { useAuthStore } from "./features/auth/store/auth.store"
import { TOASTER } from "./shared/constants/toaster.const"
import { useReviewModalStore } from "./features/review/store/review-modal.store"
import { useAccentThemeStore } from "./shared/store/accent-theme.store"

const RateExperienceModal = lazy(() =>
  import("./features/review/components/RateExperienceModal").then((m) => ({
    default: m.RateExperienceModal,
  }))
)
const AccentColorModal = lazy(() =>
  import("./shared/components/modals/AccentColorModal").then((m) => ({
    default: m.AccentColorModal,
  }))
)

function App() {
  const isReviewModalOpen = useReviewModalStore((s) => s.isOpen)
  const isAccentModalOpen = useAccentThemeStore((s) => s.isModalOpen)

  useEffect(() => {
    // Only verify session when a local session hint exists; avoids 401 console errors for guests
    if (!useAuthStore.getState().isAuthenticated) {
      useAuthStore.setState({ isLoading: false })
      return
    }

    import("./shared/apis/auth.api")
      .then(({ authApi }) => authApi.me())
      .then((user) => {
        useAuthStore.setState({ user, isAuthenticated: true, isLoading: false })
      })
      .catch(() => {
        useAuthStore.setState({ user: null, isAuthenticated: false, isLoading: false })
      })
  }, [])

  return (
    <ThemeProvider>
      <RouterProvider router={router} />
      {isReviewModalOpen && (
        <Suspense fallback={null}>
          <RateExperienceModal />
        </Suspense>
      )}
      {isAccentModalOpen && (
        <Suspense fallback={null}>
          <AccentColorModal />
        </Suspense>
      )}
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
