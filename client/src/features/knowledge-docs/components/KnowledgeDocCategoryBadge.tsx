import React from "react"
import {
  HelpCircle,
  ShieldAlert,
  Sparkles,
  CalendarCheck,
  CreditCard,
  Layers,
  LifeBuoy,
} from "lucide-react"
import type { KnowledgeDocumentCategory } from "../types/knowledge-docs.types"
import { KNOWLEDGE_DOC_CATEGORIES } from "../constants/knowledge-doc-categories.const"
import SelectInput from "@/shared/components/form/SelectInput"

interface KnowledgeDocCategoryBadgeProps {
  category: KnowledgeDocumentCategory
  className?: string
  editable?: boolean
  onChange?: (category: KnowledgeDocumentCategory) => void
}

export const KnowledgeDocCategoryBadge: React.FC<KnowledgeDocCategoryBadgeProps> = ({
  category,
  className = "",
  editable = false,
  onChange,
}) => {
  const getCategoryConfig = (cat: KnowledgeDocumentCategory) => {
    switch (cat) {
      case "FAQ":
        return {
          icon: HelpCircle,
          colorClass: "bg-info/10 text-info border-info/20",
          label: "FAQ",
        }
      case "POLICY":
        return {
          icon: ShieldAlert,
          colorClass: "bg-primary/10 text-primary border-primary/20",
          label: "Policy",
        }
      case "SERVICE":
        return {
          icon: Sparkles,
          colorClass: "bg-info/10 text-info border-info/20",
          label: "Service",
        }
      case "BOOKING":
        return {
          icon: CalendarCheck,
          colorClass: "bg-success/10 text-success border-success/20",
          label: "Booking",
        }
      case "PAYMENT":
        return {
          icon: CreditCard,
          colorClass: "bg-warning/10 text-warning border-warning/20",
          label: "Payment",
        }
      case "QUEUE":
        return {
          icon: Layers,
          colorClass: "bg-primary/10 text-primary border-primary/20",
          label: "Queue",
        }
      case "SUPPORT":
        return {
          icon: LifeBuoy,
          colorClass: "bg-destructive/10 text-destructive border-destructive/20",
          label: "Support",
        }
      default:
        return {
          icon: Sparkles,
          colorClass: "bg-muted text-muted-foreground border-border",
          label: cat,
        }
    }
  }

  const { icon: Icon, colorClass, label } = getCategoryConfig(category)

  if (editable) {
    return (
      <SelectInput
        value={category}
        onChange={(val) => onChange?.(val as KnowledgeDocumentCategory)}
        options={KNOWLEDGE_DOC_CATEGORIES.map((cat) => {
          const cfg = getCategoryConfig(cat)
          const CatIcon = cfg.icon
          return {
            label: cfg.label,
            value: cat,
            icon: <CatIcon className="w-3.5 h-3.5" />,
          }
        })}
        className={`w-36 ${className}`}
      />
    )
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${colorClass} ${className}`}
    >
      <Icon className="w-3.5 h-3.5" />
      {label}
    </span>
  )
}

export default KnowledgeDocCategoryBadge
