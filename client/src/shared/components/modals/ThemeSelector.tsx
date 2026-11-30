import { themes, type ThemeKey } from "@/shared/constants/themes.const"
import { applyTheme } from "@/shared/utils/theme"
import { Check } from "lucide-react"

interface ThemeSelectorProps {
  selectedTheme: ThemeKey
  onSelect: (themeKey: ThemeKey) => void
}

export function ThemeSelector({ selectedTheme, onSelect }: ThemeSelectorProps) {
  return (
    <div className="grid grid-cols-3 gap-y-6 gap-x-3">
      {(Object.entries(themes) as [ThemeKey, (typeof themes)[ThemeKey]][]).map(([key, theme]) => {
        const isSelected = selectedTheme === key

        return (
          <button
            key={key}
            type="button"
            onClick={() => {
              applyTheme(key)
              onSelect(key)
            }}
            aria-label={theme.label}
            aria-pressed={isSelected}
            className="group flex flex-col items-center gap-2 cursor-pointer"
          >
            <span
              className={`
                  flex h-16 w-16 items-center justify-center rounded-full
                  transition-all duration-200
                  group-hover:scale-105
                  ${
                    isSelected
                      ? "ring-[3px] ring-primary ring-offset-[3px] ring-offset-card"
                      : "border border-black/5"
                  }
                `}
              style={{
                backgroundColor: `rgb(${theme.light.primary})`,
              }}
            >
              {isSelected && <Check className="h-6 w-6 text-white drop-shadow" />}
            </span>

            <span
              className={`text-sm font-semibold transition-colors ${
                isSelected ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"
              }`}
            >
              {theme.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
