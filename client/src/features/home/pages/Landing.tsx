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

export default function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-300">
      <HeroSection />
      <Suspense fallback={<div className="min-h-[320px]" />}>
        <FeaturesSection />
        <HowItWorksSection />
        <ProductPreviewSection />
        <TechCapabilitiesSection />
        <CTASection />
      </Suspense>
    </div>
  )
}
