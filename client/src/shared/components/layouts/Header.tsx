import { Link, useLocation, useNavigate } from "react-router-dom"
import { Heart, Palette } from "lucide-react"
import { NotificationDropdown } from "@/features/notification"
import ProfileDropdown from "../header/ProfileDropdown"
import { useAuthStore } from "../../../features/auth/store/auth.store"
import { APP_ROUTES } from "../../constants/appRoutes.const"
import { useAccentThemeStore } from "../../store/accent-theme.store"
import ThemeToggle from "../header/ThemeToggle"
import { WashQueueLogo } from "../ui/WashQueueLogo"

export default function Header({ role }: { role?: string }) {
  const location = useLocation()
  const pathname = location.pathname
  const navigate = useNavigate()
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const openAccentModal = useAccentThemeStore((s) => s.openModal)

  const currentRole =
    (role?.toLowerCase() as "admin" | "manager" | "owner" | "customer") || "customer"

  const isCustomer = currentRole === "customer"

  const navLinks = {
    admin: [],
    manager: [],
    owner: [],
    customer: [
      { name: "Home", path: APP_ROUTES.HOME },
      { name: "Stations", path: "/stations" },
    ],
  }

  const activeLinks = navLinks[currentRole as keyof typeof navLinks] || []

  const roleBadges = {
    admin: {
      label: "Admin",
      className: "bg-primary/10 text-primary border border-primary/20",
    },
    manager: {
      label: "Manager",
      className: "bg-indigo-500/10 text-indigo-400 border border-indigo-500/20",
    },
    owner: {
      label: "Owner",
      className: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
    },
    customer: null,
  }

  const activeBadge = roleBadges[currentRole as keyof typeof roleBadges]

  return (
    <header className="fixed top-0 sm:top-1.5 z-[100] w-full sm:w-[calc(100%-1rem)] sm:left-1/2 sm:-translate-x-1/2 rounded-b-3xl sm:rounded-[3rem] border-b sm:border border-border bg-card/95 sm:bg-card/90 backdrop-blur-md transition-all duration-300 shadow-xs sm:shadow-md">
      <div className="mx-auto w-full px-3 sm:px-5 py-2 sm:py-2.5 flex items-center justify-between">
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <Link to="/" className="flex items-center gap-1.5 sm:gap-2 group">
            <WashQueueLogo className="h-7 w-7 sm:h-8 sm:w-8 group-hover:scale-105" />
            <span className="text-lg sm:text-xl font-bold italic tracking-tight text-primary">
              WashQueue
            </span>
          </Link>

          {activeBadge && (
            <span
              className={`hidden lg:inline-flex items-center rounded-full px-2.5 py-0.5 text-[10px] font-semibold tracking-wide transition-all duration-300 ${activeBadge.className}`}
            >
              {activeBadge.label}
            </span>
          )}
        </div>

        <div className="hidden md:flex justify-center max-w-lg mx-auto flex-1">
          <nav className="flex items-center gap-6">
            {activeLinks.map((link) => {
              const isActive = pathname === link.path
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  className={`text-sm font-medium transition-colors hover:text-foreground relative py-1.5 flex items-center gap-1.5 ${
                    isActive ? "text-foreground font-semibold" : "text-muted-foreground"
                  }`}
                >
                  {link.name}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 h-0.5 w-full rounded-full bg-primary" />
                  )}
                </Link>
              )
            })}
          </nav>
        </div>

        <div className="flex justify-end items-center gap-1.5 sm:gap-3 shrink-0">
          {!isAuthenticated && (
            <>
              <button
                type="button"
                onClick={openAccentModal}
                className="rounded-full border border-border bg-card p-2 text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors cursor-pointer"
                aria-label="Choose accent color"
                title="Accent Color"
              >
                <Palette size={18} />
              </button>
              <ThemeToggle />
            </>
          )}
          {isAuthenticated && isCustomer && (
            <Link
              to={APP_ROUTES.BOOKMARKS}
              className="text-muted-foreground hidden sm:block hover:text-foreground p-1.5 sm:p-2 hover:bg-muted/50 rounded-full transition-colors cursor-pointer"
              aria-label="View Bookmarks"
            >
              <Heart className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
            </Link>
          )}

          {isAuthenticated && <NotificationDropdown />}

          {isAuthenticated ? (
            <ProfileDropdown currentRole={currentRole} />
          ) : (
            <button
              onClick={() => navigate(APP_ROUTES.AUTH.LOGIN)}
              className="flex items-center justify-center px-4 sm:px-5 py-2 sm:py-2.5 bg-primary text-background font-bold rounded-full transition-all duration-200 cursor-pointer shadow-md text-xs"
            >
              Login
            </button>
          )}
        </div>
      </div>
    </header>
  )
}
