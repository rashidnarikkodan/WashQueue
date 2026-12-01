import { lazy, Suspense } from "react"
import HeroSection from "../components/landingSections/HeroSection"

const FeaturesSection = lazy(() => import("../components/landingSections/FeaturesSection"))
const HowItWorksSection = lazy(() => import("../components/landingSections/HowItWorksSection"))
const ProductPreviewSection = lazy(
  () => import("../components/landingSections/ProductPreviewSection")
)
const TechCapabilitiesSection = lazy(
  () => import("../components/landingSections/TechCapabilitiesSection")
)
const CTASection = lazy(() => import("../components/landingSections/CTASection"))

const offscreenSectionClass = "[content-visibility:auto] [contain-intrinsic-size:auto_560px]"

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      <HeroSection />
      <Suspense fallback={<div className="min-h-[320px]" />}>
        <div className={offscreenSectionClass}>
          <FeaturesSection />
        </div>
        <div className={offscreenSectionClass}>
          <HowItWorksSection />
        </div>
        <div className={offscreenSectionClass}>
          <ProductPreviewSection />
        </div>
        <div className={offscreenSectionClass}>
          <TechCapabilitiesSection />
        </div>
        <div className={offscreenSectionClass}>
          <CTASection />
        </div>
      </Suspense>
    </div>
  )
}
