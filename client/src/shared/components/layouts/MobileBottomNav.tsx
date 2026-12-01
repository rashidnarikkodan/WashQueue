import { useState, useRef, useEffect, useCallback } from "react"
import { NavLink, useLocation } from "react-router-dom"
import { Menu, ChevronRight } from "lucide-react"
import type { SidebarItem } from "../../config/sidebar.config"

interface MobileBottomNavProps {
  items: SidebarItem[]
  showMenuSheet?: boolean
}

const DISMISS_THRESHOLD_PX = 80

export default function MobileBottomNav({ items, showMenuSheet = true }: MobileBottomNavProps) {
  const location = useLocation()
  const [isSheetOpen, setIsSheetOpen] = useState(false)
  const [dragY, setDragY] = useState(0)
  const [isDragging, setIsDragging] = useState(false)

  const dragStartYRef = useRef<number | null>(null)
  const dragCurrentYRef = useRef(0)

  const hasOverflowMenu = showMenuSheet && items.length > 4
  const primaryItems = hasOverflowMenu ? items.slice(0, 4) : items.slice(0, 5)
  const overflowItems = hasOverflowMenu ? items.slice(4) : []

  const isPathActive = useCallback(
    (path: string) => {
      if (path === "/") return location.pathname === "/"
      return location.pathname === path || location.pathname.startsWith(`${path}/`)
    },
    [location.pathname]
  )

  const isOverflowRouteActive = overflowItems.some((item) => isPathActive(item.path))

  const closeSheet = useCallback(() => {
    setIsSheetOpen(false)
    setDragY(0)
    setIsDragging(false)
    dragStartYRef.current = null
    dragCurrentYRef.current = 0
  }, [])

  // Close sheet on Escape key
  useEffect(() => {
    if (!isSheetOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeSheet()
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isSheetOpen, closeSheet])

  // Lock body scroll while bottom sheet is open
  useEffect(() => {
    if (!isSheetOpen) return
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [isSheetOpen])

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    dragStartYRef.current = e.clientY
    dragCurrentYRef.current = 0
    setIsDragging(true)
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStartYRef.current === null) return
    const delta = Math.max(0, e.clientY - dragStartYRef.current)
    dragCurrentYRef.current = delta
    setDragY(delta)
  }

  const handlePointerUp = () => {
    if (dragStartYRef.current === null) return
    const finalDelta = dragCurrentYRef.current
    dragStartYRef.current = null
    setIsDragging(false)

    if (finalDelta >= DISMISS_THRESHOLD_PX) {
      closeSheet()
    } else {
      setDragY(0)
      dragCurrentYRef.current = 0
    }
  }

  return (
    <>
      {/* Fixed Bottom Navigation Bar (mobile only) */}
      <nav
        aria-label="Mobile navigation"
        className="fixed bottom-0 left-0 right-0 z-40 md:hidden bg-card/95 backdrop-blur-md border-t rounded-t-2xl border-border pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(0,0,0,0.08)]"
      >
        <div
          className="grid items-center h-16 px-1"
          style={{
            gridTemplateColumns: `repeat(${primaryItems.length + (hasOverflowMenu ? 1 : 0)}, minmax(0, 1fr))`,
          }}
        >
          {primaryItems.map((item) => {
            const Icon = item.icon
            const active = isPathActive(item.path)

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/"}
                onClick={closeSheet}
                className={`relative flex flex-col items-center justify-center gap-1 h-full px-1 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg ${
                  active
                    ? "text-primary font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {active && (
                  <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary" />
                )}
                <Icon className="w-5 h-5 shrink-0" strokeWidth={active ? 2.25 : 1.75} />
                <span className="text-[10px] leading-none truncate max-w-full">
                  {item.shortName || item.name}
                </span>
              </NavLink>
            )
          })}

          {hasOverflowMenu && (
            <button
              type="button"
              onClick={() => setIsSheetOpen((prev) => !prev)}
              aria-label="More navigation options"
              aria-expanded={isSheetOpen}
              className={`relative flex flex-col items-center justify-center gap-1 h-full px-1 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-lg ${
                isSheetOpen || isOverflowRouteActive
                  ? "text-primary font-semibold"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {isOverflowRouteActive && !isSheetOpen && (
                <span className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-primary" />
              )}
              <Menu
                className="w-5 h-5 shrink-0"
                strokeWidth={isSheetOpen || isOverflowRouteActive ? 2.25 : 1.75}
              />
              <span className="text-[10px] leading-none">Menu</span>
            </button>
          )}
        </div>
      </nav>

      {/* Backdrop + Draggable Bottom Sheet */}
      {hasOverflowMenu && isSheetOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            onClick={closeSheet}
            aria-hidden="true"
            className="fixed inset-0 bg-background/70 backdrop-blur-xs touch-none transition-opacity duration-200 animate-in fade-in"
            style={{
              opacity: Math.max(0.15, 1 - dragY / 300),
            }}
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label="More navigation"
            style={{
              transform: `translateY(${dragY}px)`,
              transition: isDragging ? "none" : "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
            className="fixed left-0 right-0 bottom-0 z-[51] bg-card border-t border-border rounded-t-2xl shadow-2xl pb-[env(safe-area-inset-bottom)] animate-in slide-in-from-bottom-6 duration-200"
          >
            {/* Draggable Handle */}
            <div
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="flex items-center justify-center pt-3.5 pb-3 cursor-grab active:cursor-grabbing touch-none select-none"
            >
              <span className="w-12 h-1.5 rounded-full bg-muted-foreground/30" />
            </div>

            {/* Remaining Navigation Links */}
            <nav
              aria-label="Additional navigation"
              className="px-4 pb-6 max-h-[75dvh] overflow-y-auto overscroll-contain flex flex-col gap-1"
            >
              {overflowItems.map((item) => {
                const Icon = item.icon
                const active = isPathActive(item.path)

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    onClick={closeSheet}
                    className={`flex items-center justify-between gap-3 px-3.5 py-3 rounded-xl text-sm transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                      active
                        ? "bg-primary/10 text-primary font-semibold"
                        : "text-foreground/90 font-medium hover:bg-muted/60 hover:text-foreground active:bg-muted"
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span
                        className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                          active
                            ? "bg-primary/15 text-primary"
                            : "bg-muted/70 text-muted-foreground"
                        }`}
                      >
                        <Icon className="w-4.5 h-4.5" />
                      </span>
                      <span className="truncate">{item.name}</span>
                    </div>
                    <ChevronRight
                      className={`w-4 h-4 shrink-0 ${
                        active ? "text-primary" : "text-muted-foreground/50"
                      }`}
                    />
                  </NavLink>
                )
              })}
            </nav>
          </div>
        </div>
      )}
    </>
  )
}
