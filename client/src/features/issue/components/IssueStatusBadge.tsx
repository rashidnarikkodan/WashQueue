import { IssueStatus } from "../types/issue.types"

interface IssueStatusBadgeProps {
  status: IssueStatus | string
  size?: "sm" | "md" | "lg"
  className?: string
}

const STATUS_CONFIG: Record<string, { label: string; dotClass: string; containerClass: string }> = {
  [IssueStatus.OPEN]: {
    label: "Open",
    dotClass: "bg-warning animate-pulse",
    containerClass: "bg-warning/10 text-warning border-warning/20 hover:bg-warning/15",
  },
  [IssueStatus.UNDER_REVIEW]: {
    label: "Under Review",
    dotClass: "bg-info animate-pulse",
    containerClass: "bg-info/10 text-info border-info/20 hover:bg-info/15",
  },
  [IssueStatus.ESCALATED]: {
    label: "Escalated",
    dotClass: "bg-destructive animate-pulse",
    containerClass:
      "bg-destructive/10 text-destructive border-destructive/20 hover:bg-destructive/15",
  },
  [IssueStatus.RESOLVED]: {
    label: "Resolved",
    dotClass: "bg-success",
    containerClass: "bg-success/10 text-success border-success/20 hover:bg-success/15",
  },
  [IssueStatus.CLOSED]: {
    label: "Closed",
    dotClass: "bg-muted-foreground",
    containerClass: "bg-muted text-muted-foreground border-border hover:bg-muted/80",
  },
}

export default function IssueStatusBadge({
  status,
  size = "md",
  className = "",
}: IssueStatusBadgeProps) {
  const normStatus = (status || IssueStatus.OPEN).toUpperCase()
  const config = STATUS_CONFIG[normStatus] || {
    label: normStatus.replace("_", " "),
    dotClass: "bg-muted-foreground",
    containerClass: "bg-muted text-muted-foreground border-border",
  }

  const sizeClasses = {
    sm: "px-2 py-0.5 text-[10px] gap-1.5",
    md: "px-2.5 py-1 text-xs gap-2",
    lg: "px-3 py-1.5 text-sm gap-2.5",
  }

  return (
    <span
      className={`inline-flex items-center rounded-full font-bold border transition-colors ${config.containerClass} ${sizeClasses[size]} ${className}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${config.dotClass}`} />
      <span>{config.label}</span>
    </span>
  )
}
