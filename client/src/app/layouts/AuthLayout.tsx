import { Suspense } from "react"
import { Link, Outlet, Navigate, useLocation } from "react-router-dom"
import { GoogleOAuthProvider } from "@react-oauth/google"
import { useShallow } from "zustand/react/shallow"
import { useAuthStore } from "../../features/auth/store/auth.store"
import { ROLE } from "../../shared/constants/role.const"
import Loading from "../../shared/components/ui/Loading"
import { WashQueueLogo } from "../../shared/components/ui/WashQueueLogo"

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

export default function AuthLayout() {
  const { isAuthenticated, user } = useAuthStore(
    useShallow((s) => ({ isAuthenticated: s.isAuthenticated, user: s.user }))
  )
  const location = useLocation()

  if (isAuthenticated && user && !["/verify-email", "/setup-account"].includes(location.pathname)) {
    if (user.role === ROLE.ADMIN) return <Navigate to="/admin/dashboard" replace />
    if (user.role === ROLE.MANAGER) return <Navigate to="/manager/dashboard" replace />
    if (user.role === ROLE.OWNER) return <Navigate to="/owner/dashboard" replace />
    return <Navigate to="/" replace />
  }

  const getLogoColor = () => {
    if (location.pathname === "/login") {
      return "sm:text-background text-forground"
    }
    if (location.pathname === "/signup") {
      return "text-foreground sm:text-primary"
    }
    return "text-primary"
  }

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <div className="flex flex-col min-h-screen bg-background">
        <header className="absolute z-40 left-0 right-0 top-0 flex items-center justify-between p-3.5 sm:p-6">
          <Link to="/" className="flex items-center gap-2 group">
            <WashQueueLogo
              className={`h-8 w-8 transition-colors duration-300 group-hover:scale-105 ${getLogoColor()}`}
            />
            <span
              className={`text-xl font-bold italic tracking-tight transition-colors duration-300 ${getLogoColor()}`}
            >
              WashQueue
            </span>
          </Link>
        </header>
        <main className="flex-1 flex items-center justify-center">
          <Suspense fallback={<Loading text="Loading..." />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </GoogleOAuthProvider>
  )
}
