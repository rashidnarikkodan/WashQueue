import { useEffect, useRef } from "react"
import { NavLink, useLocation } from "react-router-dom"
import type { SidebarItem } from "../../config/sidebar.config"
import MobileBottomNav from "./MobileBottomNav"

type Props = {
  items: SidebarItem[]
}

const Sidebar = ({ items }: Props) => {
  const location = useLocation()
  const itemRefs = useRef<(HTMLAnchorElement | null)[]>([])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable
      ) {
        return
      }

      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault()

        const activeFocusedIndex = itemRefs.current.findIndex(
          (el) => el && el === document.activeElement
        )

        let nextIndex: number
        if (activeFocusedIndex !== -1) {
          if (e.key === "ArrowDown") {
            nextIndex = (activeFocusedIndex + 1) % items.length
          } else {
            nextIndex = (activeFocusedIndex - 1 + items.length) % items.length
          }
        } else {
          const currentActiveIndex = items.findIndex((item) =>
            location.pathname.startsWith(item.path)
          )
          if (currentActiveIndex !== -1) {
            nextIndex =
              e.key === "ArrowDown"
                ? (currentActiveIndex + 1) % items.length
                : (currentActiveIndex - 1 + items.length) % items.length
          } else {
            nextIndex = e.key === "ArrowDown" ? 0 : items.length - 1
          }
        }

        const targetEl = itemRefs.current[nextIndex]
        if (targetEl) {
          targetEl.focus()
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [items, location.pathname])

  return (
    <>
      <MobileBottomNav items={items} />

      <aside
        className="
          group
          hidden
          md:flex
          fixed
          left-0
          top-[64px]
          sm:top-[96px]
          [@media(max-height:800px)]:top-[60px]
          sm:[@media(max-height:800px)]:top-[80px]
          z-40
          h-auto
          max-h-[calc(100vh-80px)]
          sm:max-h-[calc(100vh-120px)]
          [@media(max-height:800px)]:max-h-[calc(100vh-80px)]
          sm:[@media(max-height:800px)]:max-h-[calc(100vh-100px)]
          flex-col
          rounded-r-[1.5rem]
          border
          border-border
          bg-card/95
          backdrop-blur-md
          p-2
          [@media(max-height:800px)]:p-2
          transition-all
          duration-300
          shadow-lg
          overflow-y-auto
          scrollbar-none

          w-[68px]
          hover:w-[250px]
        "
      >
        <nav className="flex flex-col gap-1.5 overflow-y-auto max-h-full scrollbar-none">
          {items.map((item, index) => {
            const Icon = item.icon

            return (
              <NavLink
                key={item.path}
                to={item.path}
                ref={(el) => {
                  itemRefs.current[index] = el
                }}
                className={({ isActive }) =>
                  `
                  flex
                  items-center
                  justify-start
                  md:justify-center
                  md:group-hover:justify-start
                  overflow-hidden
                  rounded-xl
                  md:rounded-2xl
                  p-2
                  sm:p-2
                  [@media(max-height:800px)]:p-1.5
                  sm:[@media(max-height:800px)]:p-2
                  px-3
                  sm:px-4
                  md:px-3
                  md:group-hover:px-4
                  md:group-focus:text-primary-foreground
                  transition-all
                  duration-200
                  border
                  focus:outline-none
                  focus-visible:border-primary

                  ${
                    isActive
                      ? "bg-primary/10 text-primary border-primary/20 font-bold"
                      : "text-muted-foreground border-transparent hover:bg-muted/40 hover:text-foreground"
                  }
                `
                }
              >
                <div className="w-6 h-6 min-w-6 sm:w-7 sm:h-7 sm:min-w-7 flex items-center justify-center">
                  <Icon size={18} />
                </div>

                <span
                  className="
                      whitespace-nowrap
                      text-xs
                      sm:text-sm
                      font-semibold
                      ml-2.5
                      sm:ml-3
                      md:ml-0
                      md:max-w-0
                      md:opacity-0
                      overflow-hidden
                      transition-all
                      duration-200

                      md:group-hover:max-w-xs
                      md:group-hover:opacity-100
                      md:group-hover:ml-4
                  "
                >
                  {item.name}
                </span>
              </NavLink>
            )
          })}
        </nav>
      </aside>
    </>
  )
}

export default Sidebar
