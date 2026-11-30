import { IssuePriority } from "../types/issue.types"

interface IssuePriorityBadgeProps {
  priority?: IssuePriority | string
  size?: "sm" | "md"
  className?: string
}

const PRIORITY_CONFIG: Record<string, { label: string; className: string }> = {
  [IssuePriority.CRITICAL]: {
    label: "CRITICAL",
    className: "bg-destructive/20 text-destructive border-destructive/30 shadow-xs font-black",
  },
  [IssuePriority.HIGH]: {
    label: "HIGH",
    className: "bg-warning/20 text-warning border-warning/30 font-bold",
  },
  [IssuePriority.MEDIUM]: {
    label: "MEDIUM",
    className: "bg-info/15 text-info border-info/25 font-bold",
  },
  [IssuePriority.LOW]: {
    label: "LOW",
    className: "bg-success/15 text-success border-success/25 font-bold",
  },
}

export default function IssuePriorityBadge({
  priority,
  size = "md",
  className = "",
}: IssuePriorityBadgeProps) {
  const normPriority = (priority || IssuePriority.MEDIUM).toUpperCase()
  const config = PRIORITY_CONFIG[normPriority] || {
    label: normPriority,
    className: "bg-muted text-muted-foreground border-border font-bold",
  }

  const sizeClasses = {
    sm: "px-2 py-0.5 text-[9px]",
    md: "px-2.5 py-0.5 text-[10px]",
  }

  return (
    <span
      className={`inline-flex items-center uppercase tracking-wider rounded-md border ${config.className} ${sizeClasses[size]} ${className}`}
    >
      {config.label}
    </span>
  )
}
