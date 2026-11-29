import React, { useState } from "react"
import { ImageOff, MapPin, Star, Heart } from "lucide-react"
import { StationStatus, STATION_STATUS } from "@/features/station/types"
import { usersApi } from "@/shared/apis/users.api"

export interface StationCardProps {
  id: string
  name: string
  image: string
  address: string
  status: StationStatus
  rating: number
  reviewCount: number
  queueCount: number
  baysCount: number
  operatingHours?: string
  services?: string[]
  categories?: string[]
  distanceKm?: number
  startingPrice?: number
  halfWashPrice?: number
  fullWashPrice?: number
  selectedVehicleName?: string
  isFavorite?: boolean
  showFavoriteButton?: boolean
  primaryActionLabel?: string
  onClick?: () => void
  onPrimaryAction?: () => void
  onSecondaryAction?: () => void
  onFavoriteToggle?: (id: string) => void | boolean | Promise<void | boolean>
}

const STATUS_CONFIG: Record<
  StationStatus,
  { bg: string; dot: string; text: string; label: string }
> = {
  [STATION_STATUS.ACTIVE]: {
    bg: "bg-emerald-600/50 border-emerald-600/30",
    dot: "bg-emerald-400",
    text: "text-emerald-400",
    label: "Active",
  },
  [STATION_STATUS.INACTIVE]: {
    bg: "bg-muted/80 border-border",
    dot: "bg-muted-foreground",
    text: "text-muted-foreground",
    label: "Inactive",
  },
  [STATION_STATUS.DRAFT]: {
    bg: "bg-blue-600/50 border-blue-500/30",
    dot: "bg-blue-400",
    text: "text-blue-400",
    label: "Draft",
  },
  [STATION_STATUS.PENDING_REVIEW]: {
    bg: "bg-amber-500/20 border-amber-500/30",
    dot: "bg-amber-400",
    text: "text-amber-300",
    label: "Pending Review",
  },
  [STATION_STATUS.SUSPENDED]: {
    bg: "bg-orange-500/20 border-orange-500/30",
    dot: "bg-orange-400",
    text: "text-orange-300",
    label: "Suspended",
  },
  [STATION_STATUS.REJECTED]: {
    bg: "bg-red-500/20 border-red-500/30",
    dot: "bg-red-400",
    text: "text-red-300",
    label: "Rejected",
  },
}

const StationCard: React.FC<StationCardProps> = ({
  id,
  name,
  image,
  address,
  status,
  rating,
  reviewCount,
  queueCount,
  baysCount,
  services = [],
  categories = ["Car", "Bike", "SUV"],
  distanceKm,
  halfWashPrice,
  fullWashPrice,
  selectedVehicleName,
  isFavorite = false,
  showFavoriteButton = true,
  primaryActionLabel,
  onClick,
  onPrimaryAction,
  onSecondaryAction,
  onFavoriteToggle,
}) => {
  const statusCfg = STATUS_CONFIG[status] ?? STATUS_CONFIG["DRAFT"]
  const [imgError, setImgError] = useState(false)
  const [favoriteOverride, setFavoriteOverride] = useState<boolean | null>(null)
  const [isTogglingFavorite, setIsTogglingFavorite] = useState(false)
  const favorite = favoriteOverride ?? isFavorite

  const hasValidImage = image && !image.includes("placehold") && image !== "No Image" && !imgError

  const handleFavClick = async (e: React.MouseEvent) => {
    e.stopPropagation()
    if (isTogglingFavorite) return
    const nextVal = !favorite
    setFavoriteOverride(nextVal)
    setIsTogglingFavorite(true)
    try {
      if (onFavoriteToggle) {
        const result = await onFavoriteToggle(id)
        if (result === false) setFavoriteOverride(!nextVal)
      } else {
        await usersApi.toggleBookmark(id)
      }
    } catch {
      setFavoriteOverride(!nextVal)
    } finally {
      setIsTogglingFavorite(false)
    }
  }

  const getActionButtonConfig = () => {
    if (primaryActionLabel) {
      return {
        label: primaryActionLabel,
        className: "bg-primary hover:opacity-90 text-primary-foreground font-semibold shadow-md",
      }
    }

    switch (status) {
      case STATION_STATUS.REJECTED:
        return {
          label: "Edit & Retry Application",
          className: "bg-red-500 hover:bg-red-600 text-white font-semibold shadow-red-500/20",
        }
      case STATION_STATUS.DRAFT:
        return {
          label: "Continue Setup",
          className: "bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-blue-500/20",
        }
      case STATION_STATUS.PENDING_REVIEW:
        return {
          label: "Pending Admin Review",
          className: "bg-amber-500 hover:bg-amber-600 text-slate-950 font-semibold",
        }
      default:
        return {
          label: "Manage Station",
          className: "bg-primary hover:opacity-90 text-primary-foreground font-semibold shadow-md",
        }
    }
  }

  const actionBtn = getActionButtonConfig()
  const servicesText =
    services.length > 0 ? services.slice(0, 3).join(" • ") : "Exterior • Interior • Polish"
  const categoriesText =
    categories.length > 0 ? categories.slice(0, 3).join(" • ") : "Car • Bike • SUV"

  return (
    <div
      onClick={onClick}
      className="group flex flex-col rounded-xl sm:rounded-3xl bg-card border border-border shadow-2xs sm:shadow-lg hover:shadow-xl hover:border-primary/30 transition-all duration-300 overflow-hidden relative w-full cursor-pointer"
    >
      <div className="relative h-28 sm:h-48 w-full overflow-hidden shrink-0 bg-muted">
        {hasValidImage ? (
          <img
            src={image}
            alt={name}
            loading="lazy"
            decoding="async"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-muted-foreground bg-muted/60">
            <ImageOff size={22} className="opacity-50" />
            <span className="text-[10px] sm:text-xs font-bold tracking-wide uppercase opacity-70">
              No Image
            </span>
          </div>
        )}

        <div
          className={`absolute top-2 sm:top-3.5 left-2 sm:left-3.5 flex items-center px-2 sm:px-3 py-0.5 sm:py-1 gap-1 sm:gap-1.5 ${statusCfg.bg} backdrop-blur-md rounded-full border shadow-xs z-10`}
        >
          <div className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot} animate-pulse`} />
          <span
            className={`${statusCfg.text} text-[8px] sm:text-[10px] font-bold tracking-wider uppercase`}
          >
            {statusCfg.label}
          </span>
        </div>

        {showFavoriteButton && (
          <button
            onClick={handleFavClick}
            disabled={isTogglingFavorite}
            className={`absolute top-2 sm:top-3.5 right-2 sm:right-3.5 flex items-center justify-center w-7 h-7 sm:w-9 sm:h-9 rounded-full border backdrop-blur-md transition-all duration-200 z-10 disabled:opacity-60 disabled:cursor-not-allowed ${
              favorite
                ? "bg-rose-500/20 border-rose-500/40 text-rose-500"
                : "bg-card/70 border-border text-muted-foreground hover:text-foreground hover:bg-card"
            }`}
            aria-label="Toggle Favorite"
          >
            <Heart
              className={`w-3 h-3 sm:w-4 sm:h-4 ${favorite ? "fill-rose-500 text-rose-500" : ""}`}
            />
          </button>
        )}
      </div>

      <div className="flex flex-col justify-between p-2.5 sm:p-5 gap-1.5 sm:gap-3 flex-1">
        <div className="flex justify-between items-start gap-1 sm:gap-2">
          <h3 className="text-foreground text-xs sm:text-lg font-bold leading-snug line-clamp-1 group-hover:text-primary transition-colors">
            {name}
          </h3>
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0 bg-amber-500/10 border border-amber-500/20 px-1.5 sm:px-2 py-0.5 rounded-md sm:rounded-lg">
            <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-amber-500 text-amber-500" />
            <span className="text-amber-400 text-[10px] sm:text-xs font-bold">
              {rating.toFixed(1)}
            </span>
            <span className="text-muted-foreground text-[9px] sm:text-[10px]">
              ({reviewCount >= 1000 ? `${(reviewCount / 1000).toFixed(1)}k` : reviewCount})
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 text-muted-foreground text-[10px] sm:text-xs leading-tight">
          <MapPin className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-muted-foreground shrink-0" />
          <span className="line-clamp-1">
            {address}
            {distanceKm !== undefined ? ` • ${distanceKm.toFixed(1)} km` : ""}
          </span>
        </div>

        {selectedVehicleName && (halfWashPrice !== undefined || fullWashPrice !== undefined) && (
          <div className="flex items-center justify-between py-1 px-0.5 border-y border-border/50">
            <div className="flex items-baseline gap-1">
              <span className="text-[9px] sm:text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Half
              </span>
              <span className="text-xs sm:text-lg font-black text-blue-400">
                ${halfWashPrice ?? "—"}
              </span>
            </div>

            <div className="w-1 h-1 rounded-full bg-border" />

            <div className="flex items-baseline gap-1">
              <span className="text-[9px] sm:text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                Full
              </span>
              <span className="text-xs sm:text-lg font-black text-emerald-400">
                ${fullWashPrice ?? "—"}
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between text-[10px] sm:text-xs py-0.5">
          <div className="flex items-center gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            <span className="text-foreground font-semibold text-[10px] sm:text-xs truncate">
              {baysCount > 0 ? `${baysCount} Bays` : "Bays N/A"}
            </span>
          </div>

          <div className="flex items-center gap-1 text-amber-400 font-semibold text-[10px] sm:text-xs truncate">
            <div className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0 animate-pulse" />
            <span>{queueCount} in queue</span>
          </div>
        </div>

        <div className="flex flex-col gap-0.5 text-[10px] sm:text-xs text-muted-foreground">
          <p className="line-clamp-1 font-medium text-muted-foreground/90">{servicesText}</p>
          <p className="line-clamp-1 text-[9px] sm:text-[11px] text-muted-foreground/75 hidden sm:block">
            {categoriesText}
          </p>
        </div>

        <div className="flex flex-col gap-1 sm:gap-2 mt-auto pt-1">
          {onPrimaryAction && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                if (onPrimaryAction) {
                  onPrimaryAction()
                } else {
                  onClick?.()
                }
              }}
              className={`w-full py-1.5 sm:py-2.5 px-2 sm:px-4 rounded-lg sm:rounded-xl text-[11px] sm:text-sm font-bold transition-all duration-200 hover:scale-[1.01] active:scale-[0.99] cursor-pointer select-none truncate ${actionBtn.className}`}
            >
              {actionBtn.label}
            </button>
          )}
          {onSecondaryAction && (
            <button
              onClick={(e) => {
                e.stopPropagation()
                onSecondaryAction()
              }}
              className="w-full py-1 sm:py-2 px-2 sm:px-4 bg-muted hover:bg-muted/80 rounded-lg sm:rounded-xl text-foreground text-[10px] sm:text-xs font-semibold text-center transition-all cursor-pointer select-none truncate"
            >
              View Details
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default React.memo(StationCard)
