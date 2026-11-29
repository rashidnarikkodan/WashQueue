import { useState, useRef, useEffect } from "react"
import { useNavigate, Link } from "react-router-dom"
import {
  Calendar,
  CreditCard,
  Wrench,
  Headphones,
  LogOut,
  ChevronRight,
  Sun,
  Moon,
  Palette,
} from "lucide-react"
import { useTheme } from "next-themes"
import { useShallow } from "zustand/react/shallow"
import { useAuthStore } from "../../../features/auth/store/auth.store"
import { ROLE, VIEW_MODE, type RoleType } from "../../constants/role.const"
import { themes, type ThemeKey } from "../../constants/themes.const"
import { getStoredTheme } from "../../utils/theme"
import { ThemeSelector } from "../modals/ThemeSelector"

interface ProfileDropdownProps {
  currentRole: RoleType
}

export default function ProfileDropdown({ currentRole }: ProfileDropdownProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [isAccentPickerOpen, setIsAccentPickerOpen] = useState(false)
  const [selectedAccent, setSelectedAccent] = useState<ThemeKey>(() => getStoredTheme())
  const containerRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const { user, logout, setActiveViewMode } = useAuthStore(
    useShallow((s) => ({
      user: s.user,
      logout: s.logout,
      setActiveViewMode: s.setActiveViewMode,
    }))
  )
  const { setTheme, resolvedTheme } = useTheme()

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  if (!user) return null

  const getRoleLabel = () => {
    switch (currentRole) {
      case ROLE.ADMIN:
        return "System Admin"
      case ROLE.MANAGER:
        return "Station Manager"
      case ROLE.OWNER:
        return "Verified Owner"
      case ROLE.CUSTOMER:
        return "Verified User"
      default:
        return "User Access"
    }
  }

  const isOwnerOnboarded =
    user.role === ROLE.OWNER && user.onboardingStep !== undefined && user.onboardingStep >= 4

  const getCtaContent = () => {
    if (isOwnerOnboarded) {
      if (currentRole === VIEW_MODE.CUSTOMER) {
        return {
          title: "Switch to Owner Mode",
          desc: "Manage station operations & bays",
        }
      }
      if (currentRole === VIEW_MODE.OWNER) {
        return {
          title: "Switch to Customer Mode",
          desc: "Browse stations & book a wash",
        }
      }
    }

    if (user.role === ROLE.MANAGER) {
      if (currentRole === VIEW_MODE.CUSTOMER) {
        return {
          title: "Switch to Manager Mode",
          desc: "Manage arrival desk & queue board",
        }
      }
      if (currentRole === VIEW_MODE.MANAGER) {
        return {
          title: "Switch to Customer Mode",
          desc: "Browse stations & book a wash",
        }
      }
    }

    switch (currentRole) {
      case ROLE.ADMIN:
        return null
      case ROLE.MANAGER:
        return {
          title: "Walk-in Queue",
          desc: "Add new walk-in wash",
        }
      default:
        return {
          title: user.onboardingStep ? "Continue Onboarding" : "Become an Owner",
          desc: "List your service and earn",
        }
    }
  }

  const cta = getCtaContent()

  const initials = user.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .substring(0, 2)
    : "U"

  const handleRoleSwitch = () => {
    setIsOpen(false)
    if (isOwnerOnboarded) {
      if (currentRole === VIEW_MODE.CUSTOMER) {
        setActiveViewMode(VIEW_MODE.OWNER)
        navigate("/owner")
      } else {
        setActiveViewMode(VIEW_MODE.CUSTOMER)
        navigate("/")
      }
    } else if (user.role === ROLE.MANAGER) {
      if (currentRole === VIEW_MODE.CUSTOMER) {
        setActiveViewMode(VIEW_MODE.MANAGER)
        navigate("/manager/queue")
      } else {
        setActiveViewMode(VIEW_MODE.CUSTOMER)
        navigate("/")
      }
    } else {
      navigate(
        currentRole === VIEW_MODE.CUSTOMER ? "/owner/onboarding" : `/${currentRole}/dashboard`
      )
    }
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex h-9 w-9 items-center justify-center rounded-full bg-primary text-primary-foreground font-bold hover:opacity-90 transition-opacity shadow-sm ring-2 ring-background ring-offset-2 ring-offset-primary cursor-pointer"
        aria-label="User Profile"
      >
        {initials}
      </button>

      {isOpen && (
        <>
          {/* Mobile backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 sm:hidden"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

          <div className="fixed inset-x-3 top-14 sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 z-50 w-auto sm:w-88 max-w-sm max-h-[calc(100vh-4.5rem)] overflow-y-auto custom-scrollbar mx-auto sm:mx-0 rounded-2xl sm:rounded-3xl border border-border bg-card/98 sm:bg-card/95 backdrop-blur-md shadow-2xl animate-in fade-in zoom-in-95 duration-200 text-card-foreground">
            <Link
              to={currentRole === "customer" ? "/profile" : `/${currentRole}/profile`}
              onClick={() => setIsOpen(false)}
              className="p-3 sm:p-3.5 border-b border-border/50 bg-muted/30 flex items-center justify-between hover:bg-muted/50 transition-colors group cursor-pointer"
            >
              <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                <div className="flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground text-xs sm:text-sm font-extrabold shadow-md shadow-primary/20 group-hover:scale-105 transition-transform">
                  {initials}
                </div>

                <div className="flex flex-col overflow-hidden">
                  <div className="flex items-center gap-1.5 sm:gap-2">
                    <h3 className="font-extrabold text-foreground text-xs sm:text-sm truncate group-hover:text-primary transition-colors">
                      {user.name}
                    </h3>
                    <span className="shrink-0 px-2 py-0.5 rounded-full text-[9px] sm:text-[10px] font-black uppercase tracking-wider bg-primary/10 text-primary border border-primary/20">
                      {getRoleLabel()}
                    </span>
                  </div>
                  <p className="text-[11px] sm:text-xs text-muted-foreground truncate mt-0.5">
                    {user.email}
                  </p>
                </div>
              </div>
              <ChevronRight className="h-4 w-4 text-muted-foreground/50 group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0 ml-2" />
            </Link>

            {cta && (
              <div className="p-2 sm:p-3">
                <button
                  type="button"
                  onClick={handleRoleSwitch}
                  className="w-full flex items-center justify-between p-2.5 sm:p-3 rounded-xl sm:rounded-2xl bg-primary/10 hover:bg-primary/20 border border-primary/20 transition-all cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl bg-primary text-primary-foreground shadow-sm shrink-0">
                      <Wrench className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                    </div>
                    <div className="text-left">
                      <span className="block text-xs font-extrabold text-foreground">
                        {cta.title}
                      </span>
                      <span className="block text-[10px] sm:text-[11px] text-muted-foreground">
                        {cta.desc}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-primary group-hover:translate-x-1 transition-transform shrink-0" />
                </button>
              </div>
            )}

            <div className="p-1.5 sm:p-2 space-y-0.5">
              <button
                type="button"
                onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
                className="w-full flex items-center justify-between p-2 sm:p-2.5 rounded-xl hover:bg-muted/60 transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors shrink-0">
                    {resolvedTheme === "dark" ? (
                      <Moon className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                    ) : (
                      <Sun className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                    )}
                  </div>
                  <div className="text-left">
                    <span className="block text-xs font-bold text-foreground">Theme</span>
                    <span className="block text-[10px] sm:text-[11px] text-muted-foreground capitalize">
                      {resolvedTheme === "dark" ? "Dark Mode" : "Light Mode"}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-muted border border-border/50 text-[10px] font-semibold text-muted-foreground group-hover:text-foreground">
                  {resolvedTheme === "dark" ? <Moon size={11} /> : <Sun size={11} />}
                  <span className="capitalize">{resolvedTheme}</span>
                </div>
              </button>

              <div className="space-y-1.5">
                <button
                  type="button"
                  onClick={() => setIsAccentPickerOpen((prev) => !prev)}
                  className="w-full flex items-center justify-between p-2 sm:p-2.5 rounded-xl hover:bg-muted/60 transition-colors group cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors shrink-0">
                      <Palette className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                    </div>
                    <div className="text-left">
                      <span className="block text-xs font-bold text-foreground">Accent Color</span>
                      <span className="block text-[10px] sm:text-[11px] text-muted-foreground">
                        Personalize app highlight
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-muted border border-border/50 text-[10px] font-semibold text-muted-foreground group-hover:text-foreground">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{
                        backgroundColor: `rgb(${
                          resolvedTheme === "dark"
                            ? themes[selectedAccent].dark.primary
                            : themes[selectedAccent].light.primary
                        })`,
                      }}
                    />
                    <span>{themes[selectedAccent].label}</span>
                  </div>
                </button>

                {isAccentPickerOpen && (
                  <div className="px-2 pb-1.5">
                    <ThemeSelector
                      selectedTheme={selectedAccent}
                      onSelect={(themeKey) => setSelectedAccent(themeKey)}
                    />
                  </div>
                )}
              </div>
              {currentRole !== ROLE.ADMIN && (
                <Link
                  to={currentRole === "customer" ? "/bookings" : `/${currentRole}/bookings`}
                  onClick={() => setIsOpen(false)}
                  className="flex items-center justify-between p-2.5 sm:p-3 rounded-xl sm:rounded-2xl hover:bg-muted/60 transition-colors group cursor-pointer"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3">
                    <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors shrink-0">
                      <Calendar className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                    </div>
                    <div>
                      <span className="block text-xs font-bold text-foreground">My Bookings</span>
                      <span className="block text-[10px] sm:text-[11px] text-muted-foreground">
                        Track wash history & queue
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 text-muted-foreground/50 group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0" />
                </Link>
              )}

              <Link
                to="/wallet"
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-between p-2.5 sm:p-3 rounded-xl sm:rounded-2xl hover:bg-muted/60 transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors shrink-0">
                    <CreditCard className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-foreground">
                      Wallet & Refunds
                    </span>
                    <span className="block text-[10px] sm:text-[11px] text-muted-foreground">
                      Balance & transaction logs
                    </span>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground/50 group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>

              <Link
                to={currentRole === "customer" ? "/issues" : `/${currentRole}/issues`}
                onClick={() => setIsOpen(false)}
                className="flex items-center justify-between p-2.5 sm:p-3 rounded-xl sm:rounded-2xl hover:bg-muted/60 transition-colors group cursor-pointer"
              >
                <div className="flex items-center gap-2.5 sm:gap-3">
                  <div className="flex h-8 w-8 sm:h-9 sm:w-9 items-center justify-center rounded-lg sm:rounded-xl bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary transition-colors shrink-0">
                    <Headphones className="h-4 w-4 sm:h-4.5 sm:w-4.5" />
                  </div>
                  <div>
                    <span className="block text-xs font-bold text-foreground">Help & Support</span>
                    <span className="block text-[10px] sm:text-[11px] text-muted-foreground">
                      Support tickets & issues
                    </span>
                  </div>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground/50 group-hover:text-foreground group-hover:translate-x-0.5 transition-all shrink-0" />
              </Link>
            </div>

            <div className="p-2.5 sm:p-3 border-t border-border/40 bg-muted/20 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false)
                  logout()
                  navigate("/login")
                }}
                className="w-full flex items-center justify-center gap-2 p-2 sm:p-2.5 rounded-xl sm:rounded-2xl border border-red-500/30 bg-red-500/5 hover:bg-red-500/10 text-red-500 text-xs font-extrabold transition-all cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Log Out</span>
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
