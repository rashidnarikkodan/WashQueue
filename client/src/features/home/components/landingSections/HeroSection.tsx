import { lazy, Suspense, useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import { ArrowRight } from "lucide-react"

const HeroAnimation = lazy(() => import("./HeroAnimation"))

export default function HeroSection() {
  const navigate = useNavigate()
  const [showAnimation, setShowAnimation] = useState(false)

  useEffect(() => {
    // Skip heavy decorative motion/SVG animation on mobile viewports to preserve CPU & TBT
    const mq = window.matchMedia("(min-width: 768px)")
    if (!mq.matches) return

    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number
      cancelIdleCallback?: (id: number) => void
    }
    if (typeof win.requestIdleCallback === "function") {
      const id = win.requestIdleCallback(() => setShowAnimation(true), { timeout: 600 })
      return () => win.cancelIdleCallback?.(id)
    }
    const timer = window.setTimeout(() => setShowAnimation(true), 150)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <section className="relative min-h-[calc(100svh-4rem)] overflow-hidden bg-background">
      <div
        aria-hidden="true"
        className="pointer-events-none hidden md:block absolute inset-x-0 top-16 z-0 opacity-30 sm:inset-x-auto sm:-right-6 sm:-bottom-20 sm:w-[56%] lg:opacity-100 xl:-right-10 xl:top-24"
      >
        {showAnimation && (
          <Suspense fallback={null}>
            <HeroAnimation />
          </Suspense>
        )}
      </div>
      {/* Readability gradient: left side only, so the scene stays clean */}
      <div className="pointer-events-none absolute inset-y-0 left-0 z-[1] w-full bg-gradient-to-r from-background via-background/70 to-transparent lg:w-1/2" />
      {/* Gradient for text readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent" />

      {/* Existing content overlay */}
      <div className="relative z-10 mx-auto flex min-h-[calc(100svh-4rem)] max-w-7xl items-center px-6 lg:px-8">
        <div className="max-w-2xl">
          {/* Keep your existing badge, heading, paragraph and buttons here */}
          <div className="lg:col-span-6 flex flex-col items-start space-y-6 text-left relative z-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/20 bg-primary/5 text-primary text-xs font-semibold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
              Smart Vehicle Wash Booking
            </div>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black tracking-tight text-foreground leading-[1.05]">
              Life's Too Short
              <br />
              <span className="text-primary">To Wait for a Car Wash.</span>
            </h1>

            <p className="text-base sm:text-lg text-muted-foreground font-normal leading-relaxed max-w-lg">
              Seriously, who has time for that? Find the right wash station, explore services,
              compare prices, and book your preferred slot before you even grab your keys. Your car
              gets the care it deserves. You get your time back.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 w-full sm:w-auto pt-2">
              <button
                onClick={() => navigate("/signup")}
                className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-primary text-primary-foreground font-extrabold text-sm hover:bg-primary/95 transition-all shadow-lg shadow-primary/10 hover:shadow-primary/20 cursor-pointer w-full sm:w-auto"
              >
                <span>Get Started</span>
                <ArrowRight className="h-4 w-4 stroke-[2.5]" />
              </button>

              <a
                href="#how-it-works"
                className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl border border-border bg-card/45 hover:bg-card/90 text-foreground font-bold text-sm transition-all cursor-pointer w-full sm:w-auto"
              >
                Learn More
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
