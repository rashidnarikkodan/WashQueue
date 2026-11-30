export const TOASTER = {
  POSITION: "top-right",
  THEME: "system",
  DURATION: 3000,
  CLASS_NAMES: {
    toast:
      "group toast w-full max-w-[380px] !bg-card !text-card-foreground !border !border-border/90 !shadow-xl !rounded-2xl !px-4 !py-3.5 !font-sans !backdrop-blur-md !items-start !gap-3 transition-all duration-200",
    title: "!font-bold !text-sm !leading-snug !text-foreground",
    description: "!text-xs !text-muted-foreground !mt-0.5 !leading-relaxed",
    icon: "!mt-0.5 !shrink-0",
    closeButton:
      "!bg-muted/60 hover:!bg-muted !text-muted-foreground hover:!text-foreground !border !border-border !transition-colors",
    actionButton:
      "!bg-primary !text-primary-foreground !font-semibold !text-xs !rounded-lg !px-3 !py-1.5",
    cancelButton:
      "!bg-muted !text-muted-foreground !font-semibold !text-xs !rounded-lg !px-3 !py-1.5",
    success:
      "!border-primary/40 !border-l-4 !border-l-primary [&_[data-icon]]:!text-primary [&_[data-title]]:!text-foreground",
    error:
      "!border-destructive/40 !border-l-4 !border-l-destructive [&_[data-icon]]:!text-destructive [&_[data-title]]:!text-destructive",
    warning:
      "!border-amber-500/40 !border-l-4 !border-l-amber-500 [&_[data-icon]]:!text-amber-500 [&_[data-title]]:!text-foreground",
    info: "!border-primary/35 !border-l-4 !border-l-primary [&_[data-icon]]:!text-primary [&_[data-title]]:!text-foreground",
  },
} as const
