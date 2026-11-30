import { cn } from "@/shared/utils/cn"

interface WashQueueLogoProps {
  className?: string
  decorative?: boolean
}

/**
 * Reusable WashQueue brand mark (arch & car silhouette) without squircle background.
 * Uses `currentColor` and defaults to `text-primary` so it tracks the active accent color.
 */
export function WashQueueLogo({ className, decorative = true }: WashQueueLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="95 160 322 206"
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : "WashQueue Icon"}
      aria-hidden={decorative ? true : undefined}
      className={cn("h-8 w-8 shrink-0 text-primary transition-transform duration-200", className)}
    >
      <g fill="currentColor">
        <path d="M99 258 C99 182 142 166 256 166 C370 166 413 182 413 258 C413 274 410 288 405 294 C402 260 392 222 365 212 C336 202 176 202 147 212 C120 222 110 260 107 294 C102 288 99 274 99 258 Z" />

        <path
          fillRule="evenodd"
          d="M172 256 C182 232 195 224 256 224 C317 224 330 232 340 256 C348 250 364 247 375 250 C382 252 380 264 370 268 C362 271 356 271 353 274 C378 281 397 294 397 312 C397 327 383 343 363 352 C340 335 316 334 286 346 C252 360 218 361 177 355 C224 342 256 318 296 312 C332 307 362 313 386 324 C368 302 332 294 294 301 C254 308 220 336 162 341 C132 343 115 327 115 311 C115 293 134 281 159 274 C156 271 150 271 142 268 C132 264 130 252 137 250 C148 247 164 250 172 256 Z M178 274 L334 277 C324 252 315 242 256 242 C197 242 188 252 178 274 Z"
        />
      </g>
    </svg>
  )
}

export default WashQueueLogo
