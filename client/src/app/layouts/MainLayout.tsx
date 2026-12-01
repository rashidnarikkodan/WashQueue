import { lazy, Suspense } from "react"
import { Outlet, useLocation } from "react-router-dom"
import Header from "../../shared/components/layouts/Header"
import Footer from "../../shared/components/layouts/Footer"
import Loading from "../../shared/components/ui/Loading"
import { useAuthStore } from "../../features/auth/store/auth.store"
import { ROLE } from "../../shared/constants/role.const"

const MobileBottomNavWrapper = lazy(() => import("./MobileBottomNavWrapper"))
const AIFloatingTrigger = lazy(() =>
  import("../../features/artificial-intelligence/components/AIFloatingTrigger").then((m) => ({
    default: m.AIFloatingTrigger,
  }))
)

const MainLayout = () => {
  const location = useLocation()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const isAIAssistant = location.pathname.startsWith("/ai-assistant")

  return (
    <div
      className={`flex flex-col ${isAIAssistant ? "h-[100dvh] max-h-[100dvh] overflow-hidden" : "min-h-screen"} bg-background`}
    >
      <Header role={ROLE.CUSTOMER} />
      <main
        className={`flex-1 min-h-0 w-full max-w-full min-w-0 ${isAIAssistant ? "pt-14 sm:pt-[62px] overflow-hidden flex flex-col" : "pt-14 sm:pt-[62px] pb-20 md:pb-0"}`}
      >
        <Suspense
          fallback={
            <div className="min-h-[calc(100svh-4rem)] flex items-center justify-center">
              <Loading text="Loading..." />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      {!isAIAssistant && <Footer />}
      {!isAIAssistant && (
        <Suspense fallback={null}>
          <MobileBottomNavWrapper isAuthenticated={isAuthenticated} />
        </Suspense>
      )}
      {isAuthenticated && (
        <Suspense fallback={null}>
          <AIFloatingTrigger />
        </Suspense>
      )}
    </div>
  )
}

export default MainLayout
