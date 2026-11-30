import { useEffect } from "react"
import { Palette, X } from "lucide-react"
import { useShallow } from "zustand/react/shallow"
import { useAccentThemeStore } from "@/shared/store/accent-theme.store"
import { ThemeSelector } from "./ThemeSelector"

export function AccentColorModal() {
  const { accentTheme, isModalOpen, setAccentTheme, closeModal } = useAccentThemeStore(
    useShallow((s) => ({
      accentTheme: s.accentTheme,
      isModalOpen: s.isModalOpen,
      setAccentTheme: s.setAccentTheme,
      closeModal: s.closeModal,
    }))
  )

  useEffect(() => {
    if (!isModalOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeModal()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isModalOpen, closeModal])

  if (!isModalOpen) return null

  return (
    <div
      className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-200"
      onClick={closeModal}
      role="dialog"
      aria-modal="true"
      aria-labelledby="accent-color-modal-title"
    >
      <div
        className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="mb-7 flex items-start justify-between">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Palette className="h-5 w-5" />
          </div>
          <div>
            <h2
              id="accent-color-modal-title"
              className="text-xl font-extrabold tracking-tight text-foreground"
            >
              Choose your color
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Personalize your WashQueue experience.
            </p>
          </div>

          <button
            type="button"
            onClick={closeModal}
            className="rounded-xl p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            aria-label="Close accent color modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <ThemeSelector selectedTheme={accentTheme} onSelect={setAccentTheme} />
      </div>
    </div>
  )
}
