import { useState } from "react"
import { ShieldCheck, Clock, Info, MapPin, Copy, Check, Car, QrCode, Activity } from "lucide-react"
import type { Station } from "../../types"

interface StationAboutSectionProps {
  stationName: string
  description?: string
  address?: Station["address"]
  distanceKm?: number
  durationMinutes?: number
}

export function StationAboutSection({
  stationName,
  description,
  address,
  distanceKm,
  durationMinutes,
}: StationAboutSectionProps) {
  const [copied, setCopied] = useState(false)

  const addressParts = [
    address?.street,
    address?.city,
    address?.district,
    address?.state && address?.pincode
      ? `${address.state} - ${address.pincode}`
      : address?.state || address?.pincode,
    address?.country,
  ]
    .map((part) => part?.trim())
    .filter((part): part is string => Boolean(part))

  const formattedAddress = addressParts.join(", ")

  const handleCopyAddress = async () => {
    if (!formattedAddress) return
    try {
      await navigator.clipboard.writeText(formattedAddress)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard unavailable
    }
  }

  return (
    <div className="p-6 sm:p-8 rounded-2xl border border-border bg-card shadow-xl space-y-6 relative overflow-hidden">
      <Info size={120} className="absolute -right-8 -bottom-8 text-border/30 pointer-events-none" />

      <div className="space-y-3 relative z-10">
        <h2 className="text-2xl font-bold text-foreground tracking-tight">About {stationName}</h2>
        <p className="text-sm text-muted-foreground leading-relaxed max-w-5xl break-words">
          {description || "No description provided for this station."}
        </p>

        {formattedAddress && (
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <div className="flex items-start gap-2 min-w-0 text-sm text-foreground/90">
              <MapPin size={16} className="text-primary shrink-0 mt-0.5" />
              <span className="leading-relaxed break-words">{formattedAddress}</span>
            </div>

            <button
              type="button"
              onClick={handleCopyAddress}
              title="Copy full address"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
            >
              {copied ? <Check size={14} className="text-success" /> : <Copy size={14} />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
        )}

        {(typeof distanceKm === "number" || typeof durationMinutes === "number") && (
          <div className="flex flex-wrap items-center gap-5 pt-2 text-sm sm:text-base font-bold text-foreground">
            {typeof distanceKm === "number" && (
              <span className="inline-flex items-center gap-2">
                <Car size={18} className="text-primary shrink-0" />
                <span>{distanceKm.toFixed(1)} km drive</span>
              </span>
            )}
            {typeof durationMinutes === "number" && (
              <span className="inline-flex items-center gap-2">
                <Clock size={18} className="text-primary shrink-0" />
                <span>{durationMinutes} min away</span>
              </span>
            )}
          </div>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-8 pt-4 border-t border-border/60 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-success/10 border border-success/20 text-success flex items-center justify-center shrink-0">
            <ShieldCheck size={18} />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-foreground">
            Verified Station
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-success/10 border border-success/20 text-success flex items-center justify-center shrink-0">
            <Activity size={18} />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-foreground">
            Live Queue Tracking
          </span>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg bg-success/10 border border-success/20 text-success flex items-center justify-center shrink-0">
            <QrCode size={18} />
          </div>
          <span className="text-xs font-bold uppercase tracking-wider text-foreground">
            QR Check-In
          </span>
        </div>
      </div>
    </div>
  )
}
