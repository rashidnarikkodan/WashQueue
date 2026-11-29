import { Suspense } from "react"
import { Outlet, useLocation } from "react-router-dom"
import Header from "../../shared/components/layouts/Header"
import Footer from "../../shared/components/layouts/Footer"
import MobileBottomNav from "../../shared/components/layouts/MobileBottomNav"
import Loading from "../../shared/components/ui/Loading"
import { AIFloatingTrigger } from "../../features/artificial-intelligence/components/AIFloatingTrigger"
import { useAuthStore } from "../../features/auth/store/auth.store"
import { customerBottomNavItems, guestBottomNavItems } from "../../shared/config/sidebar.config"

import { ROLE } from "../../shared/constants/role.const"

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
        <Suspense fallback={<Loading text="Loading..." />}>
          <Outlet />
        </Suspense>
      </main>
      {!isAIAssistant && <Footer />}
      {!isAIAssistant && (
        <MobileBottomNav
          items={isAuthenticated ? customerBottomNavItems : guestBottomNavItems}
          showMenuSheet={false}
        />
      )}
      <AIFloatingTrigger />
    </div>
  )
}

export default MainLayout
