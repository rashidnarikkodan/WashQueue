import { cn } from "@/shared/utils/cn"

export type QynAiLogoSize = "sm" | "md" | "lg" | "xl"

interface QynAiLogoProps {
  size?: QynAiLogoSize
  className?: string
  /** Set false when the logo is not next to a "Qyn AI" wordmark */
  decorative?: boolean
}

const SIZES = {
  sm: {
    outer: "size-7 mt-[6px] sm:size-8 sm:mt-[7px]",
    inner: "size-[17px] sm:size-5",
    letter: "text-xs sm:text-sm",
  },
  md: {
    outer: "size-9 mt-[7px] sm:size-10 sm:mt-2",
    inner: "size-[22px] sm:size-[25px]",
    letter: "text-base sm:text-lg",
  },
  lg: {
    outer: "size-11 mt-[9px]",
    inner: "size-[27px]",
    letter: "text-[19px]",
  },
  xl: {
    outer: "size-16 mt-[13px] sm:size-20 sm:mt-[17px]",
    inner: "size-[39px] sm:size-[49px]",
    letter: "text-[28px] sm:text-[35px]",
  },
} as const satisfies Record<QynAiLogoSize, { outer: string; inner: string; letter: string }>

const DROP = [
  "relative grid shrink-0 place-items-center",
  "[filter:drop-shadow(0_4px_6px_rgb(var(--primary)/0.35))]",
  // body
  "before:absolute before:inset-0 before:rotate-45 before:rounded-[0_50%_50%_50%]",
  "before:bg-[linear-gradient(90deg,color-mix(in_srgb,rgb(var(--primary))_80%,white),rgb(var(--primary))_55%,color-mix(in_srgb,rgb(var(--primary))_75%,black))]",
  "before:shadow-[inset_-5px_0_8px_rgba(0,0,0,0.22),inset_4px_0_6px_rgba(255,255,255,0.3)]",
  // specular highlight
  "after:absolute after:left-[11%] after:top-[16%] after:h-[9%] after:w-[18%]",
  "after:-rotate-45 after:rounded-full after:bg-white/70 after:blur-[1px]",
].join(" ")

export function QynAiLogo({ size = "lg", className, decorative = true }: QynAiLogoProps) {
  const s = SIZES[size]

  return (
    <div
      {...(decorative ? { "aria-hidden": true } : { role: "img", "aria-label": "Qyn AI" })}
      className={cn(DROP, s.outer, className)}
    >
      <div
        className={cn(
          "relative z-10 grid place-items-center rounded-full bg-card",
          "shadow-[inset_0_1px_3px_rgb(var(--foreground)/0.2)]",
          "font-[family-name:Outfit] font-semibold leading-none text-primary",
          s.inner,
          s.letter
        )}
      >
        Q
      </div>
    </div>
  )
}

export default QynAiLogo
