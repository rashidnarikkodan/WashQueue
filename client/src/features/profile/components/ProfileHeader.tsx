import { useState } from "react"
import {
  Mail,
  Phone,
  Calendar,
  Pencil,
  CheckCircle2,
  Shield,
  Briefcase,
  Wrench,
  User,
} from "lucide-react"
import type { UserProfile } from "../types"
import { getInitials } from "@/shared/utils/avatar"

interface ProfileHeaderProps {
  name: string
  avatar?: string
  role: UserProfile["role"]
  isVerified: boolean
  email: string
  phone?: string
  createdAt?: string
  department?: string
  businessName?: string
  assignedStationName?: string
  onEditClick: () => void
}

export default function ProfileHeader({
  name,
  avatar,
  role,
  isVerified,
  email,
  phone,
  createdAt,
  department,
  businessName,
  assignedStationName,
  onEditClick,
}: ProfileHeaderProps) {
  const [imgError, setImgError] = useState(false)
  const initials = getInitials(name)

  const getRoleConfig = () => {
    switch (role) {
      case "admin":
        return {
          label: "System Administrator",
          subLabel: department || "Platform Operations",
          badgeColor: "bg-primary/10 text-primary border-primary/20",
          icon: Shield,
        }
      case "owner":
        return {
          label: "Verified Station Owner",
          subLabel: businessName || "Service Provider Partner",
          badgeColor: "bg-primary/10 text-primary border-primary/20",
          icon: Briefcase,
        }
      case "manager":
        return {
          label: "Station Manager",
          subLabel: assignedStationName || "Desk Operations Lead",
          badgeColor: "bg-primary/10 text-primary border-primary/20",
          icon: Wrench,
        }
      default:
        return {
          label: "Verified Customer",
          subLabel: "WashQueue Member",
          badgeColor: "bg-success/10 text-success border-success/20",
          icon: User,
        }
    }
  }

  const roleConfig = getRoleConfig()
  const RoleIcon = roleConfig.icon

  const formattedMemberSince = createdAt
    ? new Date(createdAt).getFullYear()
    : new Date().getFullYear()

  return (
    <div className="relative bg-card border border-border rounded-xl sm:rounded-2xl p-4 sm:p-5 lg:p-6 shadow-xs sm:shadow-xl overflow-hidden text-card-foreground">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5 sm:gap-5 min-w-0 flex-1">
          <div className="relative shrink-0">
            <div className="absolute inset-0 rounded-full bg-primary/20 blur-md sm:blur-xl opacity-50" />
            {avatar && !imgError ? (
              <img
                src={avatar}
                alt={name}
                loading="lazy"
                decoding="async"
                onError={() => setImgError(true)}
                className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 sm:border-4 border-border object-cover shadow-sm sm:shadow-xl"
              />
            ) : (
              <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full border-2 sm:border-4 border-border bg-gradient-to-br from-muted to-primary/20 flex items-center justify-center font-black text-lg sm:text-2xl text-primary shadow-sm sm:shadow-xl">
                {initials}
              </div>
            )}
          </div>

          <div className="space-y-1.5 sm:space-y-2 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <h1 className="text-xl sm:text-2xl lg:text-[26px] font-extrabold text-foreground tracking-tight">
                {name}
              </h1>

              <span
                className={`flex items-center gap-1 sm:gap-1.5 px-2.5 sm:px-3.5 py-0.5 sm:py-1 rounded-full text-[11px] sm:text-xs font-bold uppercase tracking-wider border ${roleConfig.badgeColor}`}
              >
                <RoleIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                {roleConfig.label}
              </span>

              {isVerified && (
                <span className="flex items-center gap-1 px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full text-[10px] sm:text-[11px] font-bold uppercase tracking-wider bg-success/10 text-success border border-success/20">
                  <CheckCircle2 className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                  Verified Account
                </span>
              )}
            </div>

            <p className="text-xs sm:text-sm font-semibold text-primary">{roleConfig.subLabel}</p>

            <div className="flex flex-wrap items-center gap-3 sm:gap-6 text-xs sm:text-sm text-muted-foreground font-normal pt-0 sm:pt-1">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <Mail className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
                <span className="truncate">{email}</span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <Phone className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
                <span>{phone || "No phone added"}</span>
              </div>

              <div className="flex items-center gap-1.5 sm:gap-2">
                <Calendar className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-muted-foreground" />
                <span>Member since: {formattedMemberSince}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="shrink-0 w-full md:w-auto pt-1 md:pt-0">
          <button
            type="button"
            onClick={onEditClick}
            className="w-full md:w-auto px-4 py-2 sm:px-5 sm:py-2.5 rounded-lg sm:rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs sm:text-sm transition-all shadow-xs sm:shadow-md shadow-primary/20 flex items-center justify-center gap-2 cursor-pointer whitespace-nowrap"
          >
            <Pencil className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span>Edit Profile</span>
          </button>
        </div>
      </div>
    </div>
  )
}
