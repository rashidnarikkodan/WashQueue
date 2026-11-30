import React from "react"
import { RefreshCw } from "lucide-react"

export interface RefreshButtonProps {
  onClick: () => void | Promise<void>
  isRefreshing?: boolean
  disabled?: boolean
  label?: string
  className?: string
  iconSize?: number
}

export const RefreshButton: React.FC<RefreshButtonProps> = ({
  onClick,
  isRefreshing = false,
  disabled = false,
  label = "Refresh",
  className = "",
  iconSize = 20,
}) => {
  const isDisabled = isRefreshing || disabled

  const handleClick = () => {
    if (isDisabled) return
    onClick()
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isDisabled}
      aria-label={label}
      aria-busy={isRefreshing}
      title={label}
      className={`inline-flex items-center justify-center min-h-[44px] min-w-[44px] p-2 text-muted-foreground hover:text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0 ${className}`}
    >
      <RefreshCw
        size={iconSize}
        className={`transition-transform duration-300 ${isRefreshing ? "animate-spin text-primary" : ""}`}
      />
    </button>
  )
}

export default RefreshButton
