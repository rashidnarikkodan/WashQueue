import { useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { RefreshCw } from "lucide-react"
import Breadcrumbs from "@/shared/components/ui/Breadcrumbs"
import { DataTable, DataTableToolbar } from "@/shared/components/data-table"
import { StatsHUD, type StatItem } from "@/shared/components/stats"
import type { Booking } from "../types/booking.types"
import { ROLE, type RoleType } from "@/shared/constants/role.const"
import { BOOKING_STATUS } from "@/shared/constants/booking.constants"
import { MANAGEMENT_BOOKING_TABS } from "../config/booking-tabs.config"
import { getManagementColumns } from "../config/booking-columns.config"
import { useBookingList } from "../hooks/useBookingList"
import BookingMobileCard from "../components/BookingMobileCard"

interface BookingManagementPageProps {
  role?: RoleType
}

export default function BookingManagementPage({ role = ROLE.MANAGER }: BookingManagementPageProps) {
  const navigate = useNavigate()
  const isAdmin = role === ROLE.ADMIN
  const isOwner = role === ROLE.OWNER
  const isManager = role === ROLE.MANAGER

  const {
    searchQuery,
    activeTab,
    selectedStationId,
    dateFilter,
    bookingType,
    ownerStations,
    page,
    pagination,
    filteredBookings,
    isLoading,
    error,
    managedStation,
    updateParams,
    handleRefresh,
  } = useBookingList({ isManager, isOwner, isAdmin })

  const isOwnerScopedToOwnStations = isOwner && selectedStationId === "ALL"

  const stats: StatItem[] = useMemo(() => {
    const totalCount = isOwnerScopedToOwnStations
      ? filteredBookings.length
      : (pagination?.total ?? filteredBookings.length)
    const confirmedCount = filteredBookings.filter(
      (b) => b.status === BOOKING_STATUS.CONFIRMED
    ).length
    const inProgressCount = filteredBookings.filter(
      (b) => b.status === BOOKING_STATUS.CHECKED_IN || b.status === BOOKING_STATUS.IN_SERVICE
    ).length
    const completedCount = filteredBookings.filter(
      (b) => b.status === BOOKING_STATUS.COMPLETED
    ).length
    const totalRevenue = filteredBookings
      .filter((b) => b.paymentStatus === "PAID" || b.paymentStatus === "REFUNDED")
      .reduce((sum, b) => sum + Math.max(0, (b.amount || 0) - (b.refundAmount || 0)), 0)

    if (isManager) {
      return [
        {
          label: dateFilter === "TODAY" ? "Today's Bookings" : "Total Station Bookings",
          value: totalCount,
          subtext: managedStation ? `At ${managedStation.stationName}` : "Assigned station",
          color: "blue",
        },
        {
          label: "Active In-Bay Slots",
          value: inProgressCount,
          subtext: "Active washing slots",
          color: "amber",
        },
        {
          label: "Completed Slots",
          value: completedCount,
          subtext: "Finished today",
          color: "emerald",
        },
        {
          label: "Confirmed Upcoming",
          value: confirmedCount,
          subtext: "Next scheduled slots",
          color: "indigo",
        },
      ]
    }

    if (isOwner) {
      return [
        {
          label: "Total Owned Bookings",
          value: totalCount,
          subtext: "Across all stations",
          color: "blue",
        },
        {
          label: "Active Washing Slots",
          value: inProgressCount,
          subtext: "Currently in bay",
          color: "amber",
        },
        {
          label: "Completed Services",
          value: completedCount,
          subtext: "Successfully serviced",
          color: "emerald",
        },
        {
          label: "Gross Revenue",
          value: `₹${totalRevenue.toLocaleString("en-IN")}`,
          subtext: "Retained revenue (net of refunds)",
          color: "indigo",
        },
      ]
    }

    return [
      {
        label: "System Total Bookings",
        value: totalCount,
        subtext: "Platform-wide volume",
        color: "blue",
      },
      {
        label: "Active In-Bay Washing",
        value: inProgressCount,
        subtext: "Live active queues",
        color: "amber",
      },
      {
        label: "Fulfilled Bookings",
        value: completedCount,
        subtext: "Successfully completed",
        color: "emerald",
      },
      {
        label: "Total Service Value",
        value: `₹${totalRevenue.toLocaleString("en-IN")}`,
        subtext: "System transaction volume",
        color: "indigo",
      },
    ]
  }, [
    filteredBookings,
    pagination?.total,
    isManager,
    isOwner,
    isOwnerScopedToOwnStations,
    managedStation,
    dateFilter,
  ])

  const basePath = isAdmin
    ? "/admin/bookings"
    : isOwner
      ? "/owner/bookings"
      : isManager
        ? "/manager/bookings"
        : "/bookings"

  const columns = useMemo(
    () =>
      getManagementColumns({
        onNavigate: (id) => navigate(`${basePath}/${id}`),
        isManager,
      }),
    [navigate, basePath, isManager]
  )

  const paginationMeta = useMemo(() => {
    const limit = pagination?.limit ?? 10
    const total = isOwnerScopedToOwnStations
      ? filteredBookings.length
      : (pagination?.total ?? filteredBookings.length)
    const totalPages = Math.max(1, Math.ceil(total / limit))
    return {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    }
  }, [pagination, isOwnerScopedToOwnStations, filteredBookings.length, page])

  const backPath = isAdmin
    ? "/admin/dashboard"
    : isOwner
      ? "/owner/dashboard"
      : isManager
        ? "/manager/dashboard"
        : "/"

  const selectFilters = useMemo(() => {
    const filters = []

    if (isOwner && ownerStations.length > 0) {
      filters.push({
        id: "stationFilter",
        label: "Filter by Station",
        value: selectedStationId,
        onChange: (val: string) => updateParams({ stationId: val, page: 1 }),
        options: [
          { label: "All Stations", value: "ALL" },
          ...ownerStations.map((st) => ({ label: st.name, value: st.id })),
        ],
      })
    }

    filters.push({
      id: "dateFilter",
      label: "Filter by Date",
      value: dateFilter,
      onChange: (val: string) => updateParams({ dateFilter: val, page: 1 }),
      options: [
        { label: "All Dates", value: "ALL" },
        { label: "Today's Bookings", value: "TODAY" },
        { label: "Tomorrow", value: "TOMORROW" },
        { label: "This Week", value: "THIS_WEEK" },
      ],
    })

    filters.push({
      id: "bookingType",
      label: "Booking Type",
      value: bookingType,
      onChange: (val: string) => updateParams({ bookingType: val, page: 1 }),
      options: [
        { label: "All Types", value: "ALL" },
        { label: "Walk-in Bookings", value: "WALK_IN" },
        { label: "Online Bookings", value: "ONLINE" },
      ],
    })

    return filters
  }, [isOwner, ownerStations, selectedStationId, dateFilter, bookingType, updateParams])

  const toggleFilters = useMemo(() => {
    return [
      {
        id: "todayOnlyToggle",
        label: "Today's Bookings",
        value: dateFilter === "TODAY",
        onChange: (val: boolean) => updateParams({ dateFilter: val ? "TODAY" : "ALL", page: 1 }),
      },
    ]
  }, [dateFilter, updateParams])

  return (
    <div className="w-full max-w-[1600px] mx-auto px-3 sm:px-6 md:px-8 pt-2 pb-12 sm:pb-16 space-y-4 sm:space-y-6 min-h-screen text-left animate-in fade-in duration-300">
      <Breadcrumbs
        items={[
          {
            label: isAdmin ? "Admin" : isOwner ? "Owner" : isManager ? "Manager" : "Home",
            path: backPath,
          },
          { label: "Booking Management" },
        ]}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/60">
        <div>
          <h1 className="text-xl sm:text-3xl md:text-4xl font-extrabold tracking-tight text-foreground">
            Booking Management
          </h1>
          <p className="text-[11px] sm:text-sm text-muted-foreground mt-0.5 sm:mt-1 font-medium">
            Monitor, update, and manage customer wash reservations and queue operations
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={handleRefresh}
            className="px-3 py-2 sm:px-4 sm:py-2.5 rounded-lg sm:rounded-xl border border-border bg-card text-foreground hover:bg-muted font-bold text-xs sm:text-sm flex items-center gap-1.5 sm:gap-2 transition-all shadow-xs cursor-pointer"
            title="Refresh list"
          >
            <RefreshCw
              size={14}
              className={isLoading ? "animate-spin text-primary" : "text-primary"}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 sm:p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs sm:text-sm font-semibold flex items-center justify-between">
          <span>{error}</span>
          <button onClick={handleRefresh} className="underline hover:opacity-80 text-xs">
            Retry
          </button>
        </div>
      )}

      <StatsHUD stats={stats} />

      <DataTableToolbar
        tabs={MANAGEMENT_BOOKING_TABS}
        activeTab={activeTab}
        onTabChange={(tabId) => updateParams({ tab: tabId, page: 1 })}
        searchQuery={searchQuery}
        onSearchChange={(q) => updateParams({ q, page: 1 }, { replace: true })}
        searchPlaceholder="Search booking ID, customer name, vehicle plate..."
        selectFilters={selectFilters}
        toggleFilters={toggleFilters}
      />

      <DataTable<Booking>
        data={filteredBookings}
        columns={columns}
        rowKey={(r) => r.id}
        isLoading={isLoading}
        emptyMessage="No bookings found. There are no reservations matching your current search or status filter."
        pagination={paginationMeta}
        onPageChange={(p: number) => updateParams({ page: p })}
        renderMobileCard={(booking) => (
          <BookingMobileCard
            key={booking.id}
            booking={booking}
            onNavigate={(id) => navigate(`${basePath}/${id}`)}
            showCustomerInfo
          />
        )}
      />
    </div>
  )
}
