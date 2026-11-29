import {
  CalendarCheck,
  MapPin,
  Car,
  Fuel,
  DollarSign,
  Users,
  ShieldAlert,
  CheckCircle,
  Clock,
} from "lucide-react"
import type { UserProfile } from "../types"

interface ProfileActivityStatsProps {
  role?: UserProfile["role"]
  totalBookings?: number
  favoriteStations?: number
  vehiclesAdded?: number
  activeStations?: number
  totalRevenueProcessed?: string
  activeStaff?: number
  todayQueuesHandled?: number
  inspectionsCompleted?: number
  systemUsersCount?: number
  platformStationsCount?: number
  openTicketsCount?: number
}

export default function ProfileActivityStats({
  role = "customer",
  totalBookings = 0,
  favoriteStations = 0,
  vehiclesAdded = 0,
  activeStations = 0,
  totalRevenueProcessed = "₹0",
  activeStaff = 0,
  todayQueuesHandled = 0,
  inspectionsCompleted = 0,
  systemUsersCount = 0,
  platformStationsCount = 0,
  openTicketsCount = 0,
}: ProfileActivityStatsProps) {
  if (role === "owner") {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4 lg:gap-5">
        <div className="bg-card border border-border rounded-xl sm:rounded-2xl p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between shadow-xs sm:shadow-xl relative text-card-foreground">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1.5 sm:mb-4 truncate">
            ACTIVE STATIONS
          </span>
          <div className="flex items-end justify-between">
            <span className="text-2xl sm:text-3xl lg:text-[32px] font-black text-foreground">
              {activeStations}
            </span>
            <Fuel className="w-5 h-5 sm:w-6 sm:h-6 text-primary opacity-60 mb-0.5 sm:mb-1 shrink-0" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl sm:rounded-2xl p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between shadow-xs sm:shadow-xl relative text-card-foreground">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1.5 sm:mb-4 truncate">
            TOTAL REVENUE
          </span>
          <div className="flex items-end justify-between">
            <span className="text-xl sm:text-2xl lg:text-[28px] font-black text-success truncate">
              {totalRevenueProcessed}
            </span>
            <DollarSign className="w-5 h-5 sm:w-6 sm:h-6 text-success opacity-60 mb-0.5 sm:mb-1 shrink-0" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl sm:rounded-2xl p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between shadow-xs sm:shadow-xl relative text-card-foreground col-span-2 sm:col-span-1">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1.5 sm:mb-4 truncate">
            STAFF & MANAGERS
          </span>
          <div className="flex items-end justify-between">
            <span className="text-2xl sm:text-3xl lg:text-[32px] font-black text-foreground">
              {activeStaff}
            </span>
            <Users className="w-5 h-5 sm:w-6 sm:h-6 text-primary opacity-60 mb-0.5 sm:mb-1 shrink-0" />
          </div>
        </div>
      </div>
    )
  }

  if (role === "manager") {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4 lg:gap-5">
        <div className="bg-card border border-border rounded-xl sm:rounded-2xl p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between shadow-xs sm:shadow-xl relative text-card-foreground">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1.5 sm:mb-4 truncate">
            QUEUES TODAY
          </span>
          <div className="flex items-end justify-between">
            <span className="text-2xl sm:text-3xl lg:text-[32px] font-black text-primary">
              {todayQueuesHandled}
            </span>
            <Clock className="w-5 h-5 sm:w-6 sm:h-6 text-primary opacity-60 mb-0.5 sm:mb-1 shrink-0" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl sm:rounded-2xl p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between shadow-xs sm:shadow-xl relative text-card-foreground">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1.5 sm:mb-4 truncate">
            INSPECTIONS
          </span>
          <div className="flex items-end justify-between">
            <span className="text-2xl sm:text-3xl lg:text-[32px] font-black text-success">
              {inspectionsCompleted}
            </span>
            <CheckCircle className="w-5 h-5 sm:w-6 sm:h-6 text-success opacity-60 mb-0.5 sm:mb-1 shrink-0" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl sm:rounded-2xl p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between shadow-xs sm:shadow-xl relative text-card-foreground col-span-2 sm:col-span-1">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1.5 sm:mb-4 truncate">
            TOTAL BOOKINGS PROCESSED
          </span>
          <div className="flex items-end justify-between">
            <span className="text-2xl sm:text-3xl lg:text-[32px] font-black text-foreground">
              {totalBookings}
            </span>
            <CalendarCheck className="w-5 h-5 sm:w-6 sm:h-6 text-primary opacity-60 mb-0.5 sm:mb-1 shrink-0" />
          </div>
        </div>
      </div>
    )
  }

  if (role === "admin") {
    return (
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4 lg:gap-5">
        <div className="bg-card border border-border rounded-xl sm:rounded-2xl p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between shadow-xs sm:shadow-xl relative text-card-foreground">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1.5 sm:mb-4 truncate">
            SYSTEM USERS
          </span>
          <div className="flex items-end justify-between">
            <span className="text-2xl sm:text-3xl lg:text-[32px] font-black text-primary">
              {systemUsersCount.toLocaleString()}
            </span>
            <Users className="w-5 h-5 sm:w-6 sm:h-6 text-primary opacity-60 mb-0.5 sm:mb-1 shrink-0" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl sm:rounded-2xl p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between shadow-xs sm:shadow-xl relative text-card-foreground">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1.5 sm:mb-4 truncate">
            ACTIVE STATIONS
          </span>
          <div className="flex items-end justify-between">
            <span className="text-2xl sm:text-3xl lg:text-[32px] font-black text-foreground">
              {platformStationsCount}
            </span>
            <Fuel className="w-5 h-5 sm:w-6 sm:h-6 text-primary opacity-60 mb-0.5 sm:mb-1 shrink-0" />
          </div>
        </div>

        <div className="bg-card border border-border rounded-xl sm:rounded-2xl p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between shadow-xs sm:shadow-xl relative text-card-foreground col-span-2 sm:col-span-1">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1.5 sm:mb-4 truncate">
            OPEN TICKETS & ISSUES
          </span>
          <div className="flex items-end justify-between">
            <span className="text-2xl sm:text-3xl lg:text-[32px] font-black text-destructive">
              {openTicketsCount}
            </span>
            <ShieldAlert className="w-5 h-5 sm:w-6 sm:h-6 text-destructive opacity-60 mb-0.5 sm:mb-1 shrink-0" />
          </div>
        </div>
      </div>
    )
  }

  // Customer default
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4 lg:gap-5">
      <div className="bg-card border border-border rounded-xl sm:rounded-2xl p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between shadow-xs sm:shadow-xl relative text-card-foreground">
        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1.5 sm:mb-4 truncate">
          TOTAL BOOKINGS
        </span>
        <div className="flex items-end justify-between">
          <span className="text-2xl sm:text-3xl lg:text-[32px] font-black text-foreground">
            {totalBookings.toLocaleString()}
          </span>
          <CalendarCheck className="w-5 h-5 sm:w-6 sm:h-6 text-primary opacity-50 mb-0.5 sm:mb-1 shrink-0" />
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl sm:rounded-2xl p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between shadow-xs sm:shadow-xl relative text-card-foreground">
        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1.5 sm:mb-4 truncate">
          FAVORITES
        </span>
        <div className="flex items-end justify-between">
          <span className="text-2xl sm:text-3xl lg:text-[32px] font-black text-foreground">
            {favoriteStations < 10 ? `0${favoriteStations}` : favoriteStations}
          </span>
          <MapPin className="w-5 h-5 sm:w-6 sm:h-6 text-primary opacity-50 mb-0.5 sm:mb-1 shrink-0" />
        </div>
      </div>

      <div className="bg-card border border-border rounded-xl sm:rounded-2xl p-3.5 sm:p-5 lg:p-6 flex flex-col justify-between shadow-xs sm:shadow-xl relative text-card-foreground col-span-2 sm:col-span-1">
        <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-muted-foreground block mb-1.5 sm:mb-4 truncate">
          VEHICLES ADDED
        </span>
        <div className="flex items-end justify-between">
          <span className="text-2xl sm:text-3xl lg:text-[32px] font-black text-foreground">
            {vehiclesAdded < 10 ? `0${vehiclesAdded}` : vehiclesAdded}
          </span>
          <Car className="w-5 h-5 sm:w-6 sm:h-6 text-primary opacity-50 mb-0.5 sm:mb-1 shrink-0" />
        </div>
      </div>
    </div>
  )
}
