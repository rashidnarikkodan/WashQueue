import { Suspense } from "react"
import { Outlet, Navigate } from "react-router-dom"
import Sidebar from "../../shared/components/layouts/Sidebar"
import Header from "../../shared/components/layouts/Header"
import { adminSideBarItems } from "../../shared/config/sidebar.config"
import { useShallow } from "zustand/react/shallow"
import { useAuthStore } from "../../features/auth/store/auth.store"
import { ROLE } from "../../shared/constants/role.const"
import Loading from "../../shared/components/ui/Loading"

const AdminLayout = () => {
  const { isAuthenticated, user, isLoading } = useAuthStore(
    useShallow((s) => ({
      isAuthenticated: s.isAuthenticated,
      user: s.user,
      isLoading: s.isLoading,
    }))
  )

  if (isLoading) {
    return <Loading fullScreen text="Loading Administrator Dashboard..." />
  }

  if (!isAuthenticated || !user || user.role !== ROLE.ADMIN) {
    return <Navigate to="/login" replace />
  }

  if (user && !user.isVerified && user.authProvider === "local") {
    return <Navigate to="/verify-email" replace />
  }

  return (
    <div className="flex flex-col min-h-screen bg-background">
      <Header role={ROLE.ADMIN} />
      <div className="flex flex-1 pt-14 sm:pt-[64px] w-full max-w-full min-w-0">
        <Sidebar items={adminSideBarItems} />
        <main className="flex-1 md:pl-[92px] px-3 sm:px-5 pb-16 md:pb-6 overflow-y-auto w-full max-w-full min-w-0">
          <Suspense fallback={<Loading text="Loading page..." />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
    </div>
  )
}

export default AdminLayout
