import { useState } from "react"
import { useNavigate } from "react-router-dom"
import { CheckCircle2, Download, Info, PlusSquare, Share, Smartphone } from "lucide-react"
import { usePwaInstall } from "@/shared/hooks/usePwaInstall"

export default function CTASection() {
  const navigate = useNavigate()
  const { installMode, isIos, isPrompting, promptOutcome, promptInstall } = usePwaInstall()
  const [showInstructions, setShowInstructions] = useState(false)

  const handleInstallClick = async () => {
    if (installMode === "installed") {
      navigate("/login")
      return
    }
    if (installMode === "native") {
      const outcome = await promptInstall()
      if (outcome === "unavailable") {
        setShowInstructions(true)
      }
      return
    }
    setShowInstructions((prev) => !prev)
  }

  const ctaLabel =
    installMode === "installed"
      ? "App Installed — Open WashQueue"
      : installMode === "ios-safari"
        ? "Install on iOS"
        : isPrompting
          ? "Opening Install Prompt..."
          : "Install WashQueue App"

  const CtaIcon =
    installMode === "installed"
      ? CheckCircle2
      : installMode === "ios-safari"
        ? Smartphone
        : Download

  return (
    <section className="py-20 md:py-28 max-w-5xl mx-auto px-6">
      <div className="p-8 sm:p-16 rounded-[2.5rem] bg-primary text-primary-foreground shadow-2xl relative overflow-hidden text-center flex flex-col items-center space-y-6">
        <div className="absolute top-0 left-0 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-64 h-64 bg-background/20 rounded-full blur-3xl pointer-events-none" />

        <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight max-w-2xl leading-none">
          Stop Waiting in Line.
          <br />
          Start Booking Smart.
        </h2>

        <p className="text-base sm:text-lg opacity-90 max-w-xl font-medium leading-relaxed">
          Join thousands of premium car owners who have reclaimed their time with the WashQueue
          network.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 pt-4 w-full sm:w-auto">
          <button
            type="button"
            onClick={handleInstallClick}
            disabled={isPrompting}
            className="inline-flex items-center justify-center px-8 py-3.5 rounded-xl bg-background text-foreground font-bold hover:bg-muted disabled:opacity-70 transition-colors shadow-lg cursor-pointer"
          >
            <CtaIcon className="mr-2 h-5 w-5 shrink-0" />
            {ctaLabel}
          </button>
        </div>

        {showInstructions && installMode === "ios-safari" && (
          <div className="w-full max-w-md rounded-2xl bg-background/15 border border-primary-foreground/25 backdrop-blur-sm p-4 text-left text-sm space-y-2.5">
            <p className="font-bold flex items-center gap-2">
              <Smartphone className="h-4 w-4 shrink-0" />
              Add WashQueue to your Home Screen
            </p>
            <ol className="space-y-1.5 text-xs sm:text-sm opacity-95 list-decimal list-inside">
              <li className="flex items-center gap-1.5 flex-wrap">
                <span>1. Tap the</span>
                <span className="inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-md bg-background/20">
                  <Share className="h-3.5 w-3.5" /> Share
                </span>
                <span>button in Safari&apos;s toolbar.</span>
              </li>
              <li className="flex items-center gap-1.5 flex-wrap">
                <span>2. Scroll down and tap</span>
                <span className="inline-flex items-center gap-1 font-semibold px-2 py-0.5 rounded-md bg-background/20">
                  <PlusSquare className="h-3.5 w-3.5" /> Add to Home Screen
                </span>
                <span>.</span>
              </li>
            </ol>
          </div>
        )}

        {showInstructions && installMode === "unsupported" && (
          <div className="w-full max-w-md rounded-2xl bg-background/15 border border-primary-foreground/25 backdrop-blur-sm p-4 text-left text-xs sm:text-sm space-y-1.5">
            <p className="font-bold flex items-center gap-2">
              <Info className="h-4 w-4 shrink-0" />
              Browser Installation Alternative
            </p>
            <p className="opacity-95 leading-relaxed">
              {isIos
                ? "Open this page in Safari on your iPhone or iPad, then tap Share → Add to Home Screen."
                : 'One-click install isn\'t available in this browser. Open your browser menu and choose "Install app" / "Add to Home Screen", or open WashQueue in Chrome or Edge.'}
            </p>
          </div>
        )}

        {promptOutcome === "dismissed" && installMode !== "installed" && (
          <p className="text-xs opacity-85">
            Install prompt dismissed — you can install WashQueue anytime from your browser menu.
          </p>
        )}
      </div>
    </section>
  )
}
