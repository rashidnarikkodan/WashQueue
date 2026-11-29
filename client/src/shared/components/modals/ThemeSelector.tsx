import { themes, type ThemeKey } from "@/shared/constants/themes.const"
import { applyTheme } from "@/shared/utils/theme"

interface ThemeSelectorProps {
  selectedTheme: ThemeKey
  onSelect: (themeKey: ThemeKey) => void
}

export function ThemeSelector({ selectedTheme, onSelect }: ThemeSelectorProps) {
  return (
    <div className="grid grid-cols-3 gap-1.5">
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
            className={`flex items-center gap-1.5 rounded-xl border px-2 py-1.5 text-[11px] font-semibold transition-all cursor-pointer ${
              isSelected
                ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary/30"
                : "border-border/60 bg-background/60 text-muted-foreground hover:bg-muted/70 hover:text-foreground"
            }`}
          >
            <span
              className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/10"
              style={{
                backgroundColor: `rgb(${theme.light.primary})`,
              }}
            />
            <span className="truncate">{theme.label}</span>
          </button>
        )
      })}
    </div>
  )
}
