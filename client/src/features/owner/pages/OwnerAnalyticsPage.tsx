import { useState, useEffect, useCallback, useMemo, useRef } from "react"
import {
  TrendingUp,
  Wallet,
  Building2,
  RefreshCw,
  Download,
  CreditCard,
  ReceiptText,
  BadgeIndianRupee,
  ArrowUpRight,
} from "lucide-react"
import { useNavigate } from "react-router-dom"
import { useUrlListingParams } from "@/shared/hooks/useUrlListingParams"
import { toast } from "sonner"
import {
  analyticsApi,
  type OwnerDashboardData,
  type OwnerStationSummary,
  type OwnerStationSortBy,
  type DateRangeFilter,
} from "@/shared/apis/analytics.api"
import { APP_ROUTES } from "@/shared/constants/appRoutes.const"
import { StatsHUD, type StatItem } from "@/shared/components/stats"
import Breadcrumbs from "@/shared/components/ui/Breadcrumbs"
import { DataTable } from "@/shared/components/data-table"

import DateRangeTabs from "@/shared/components/analytics/DateRangeTabs"

const STATION_SORT_OPTIONS: Array<{ label: string; value: OwnerStationSortBy }> = [
  { label: "Highest Revenue", value: "HIGHEST_REVENUE" },
  { label: "Lowest Revenue", value: "LOWEST_REVENUE" },
  { label: "Most Bookings", value: "MOST_BOOKINGS" },
  { label: "Highest Completed", value: "HIGHEST_COMPLETED" },
  { label: "Best Performing", value: "BEST_PERFORMING" },
]

const STATIONS_PAGE_SIZE = 10

export default function OwnerAnalyticsPage() {
  const navigate = useNavigate()
  const { getParam, getNumberParam, updateParams } = useUrlListingParams()
  const defaultYear = new Date().getFullYear()
  const defaultMonth = new Date().getMonth() + 1

  const dateRange = (getParam("range", "30_DAYS") as DateRangeFilter) || "30_DAYS"
  const selectedStationId = getParam("stationId", "ALL")
  const sortBy = (getParam("sort", "HIGHEST_REVENUE") as OwnerStationSortBy) || "HIGHEST_REVENUE"
  const currentPage = getNumberParam("page", 1, 1, 1000)
  const selectedYear = getNumberParam("year", defaultYear, 2020, 2100)
  const selectedMonth = getNumberParam("month", defaultMonth, 1, 12)
  const customStartDate = getParam("start", "")
  const customEndDate = getParam("end", "")
  const [data, setData] = useState<OwnerDashboardData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isRefreshing, setIsRefreshing] = useState(false)

  const cacheRef = useRef<Record<string, OwnerDashboardData>>({})

  const fetchAnalyticsData = useCallback(
    async (
      targetRange: DateRangeFilter = dateRange,
      targetStation: string = selectedStationId,
      year: number = selectedYear,
      month: number = selectedMonth,
      start?: string,
      end?: string,
      targetSort: OwnerStationSortBy = sortBy
    ) => {
      setIsRefreshing(true)
      try {
        const res = await analyticsApi.getOwnerDashboard(
          targetRange,
          targetStation,
          year,
          month,
          start || customStartDate,
          end || customEndDate,
          targetSort
        )
        const cacheKey = `${targetRange}_${targetStation}_${year}_${month}_${start || customStartDate}_${end || customEndDate}_${targetSort}`
        cacheRef.current[cacheKey] = res
        setData(res)
      } catch {
        toast.error("Failed to load owner financial analytics data")
      } finally {
        setIsRefreshing(false)
      }
    },
    [
      dateRange,
      selectedStationId,
      selectedYear,
      selectedMonth,
      customStartDate,
      customEndDate,
      sortBy,
    ]
  )

  const handleDateRangeChange = (newRange: DateRangeFilter) => {
    if (newRange === dateRange) return
    if (newRange !== "CUSTOM") {
      updateParams(
        { range: newRange === "30_DAYS" ? null : newRange, start: null, end: null },
        { resetPage: true }
      )
    } else {
      updateParams({ range: newRange }, { resetPage: true })
    }
  }

  const handleStationChange = (newStationId: string) => {
    if (newStationId === selectedStationId) return
    updateParams({ stationId: newStationId === "ALL" ? null : newStationId }, { resetPage: true })
  }

  const handleSortChange = (newSort: string) => {
    if (newSort === sortBy) return
    updateParams({ sort: newSort === "HIGHEST_REVENUE" ? null : newSort }, { resetPage: true })
  }

  useEffect(() => {
    let ignore = false
    void Promise.resolve().then(async () => {
      if (ignore) return
      if (dateRange === "CUSTOM" && (!customStartDate || !customEndDate)) {
        setIsLoading(false)
        return
      }

      const cacheKey = `${dateRange}_${selectedStationId}_${selectedYear}_${selectedMonth}_${customStartDate}_${customEndDate}_${sortBy}`
      const cached = cacheRef.current[cacheKey]
      if (cached) {
        setData(cached)
        setIsLoading(false)
        return
      }

      try {
        const res = await analyticsApi.getOwnerDashboard(
          dateRange,
          selectedStationId,
          selectedYear,
          selectedMonth,
          customStartDate,
          customEndDate,
          sortBy
        )
        if (ignore) return
        cacheRef.current[cacheKey] = res
        setData(res)
      } catch {
        if (!ignore) toast.error("Failed to load owner financial analytics data")
      } finally {
        if (!ignore) setIsLoading(false)
      }
    })
    return () => {
      ignore = true
    }
  }, [
    dateRange,
    selectedStationId,
    selectedYear,
    selectedMonth,
    customStartDate,
    customEndDate,
    sortBy,
  ])

  const kpis = data?.kpis
  const totalGross = kpis?.totalGrossRevenue || 0
  const netEarnings = kpis?.netSettlementAmount ?? 0
  const platformFee = Math.max(0, totalGross - netEarnings)
  const totalBookings = kpis?.totalBookings || 0
  const avgOrderValue = totalBookings > 0 ? Math.round(totalGross / totalBookings) : 0

  const selectedStationObj = useMemo(() => {
    if (selectedStationId === "ALL") return null
    return (data?.stations || []).find((s) => s.stationId === selectedStationId)
  }, [data?.stations, selectedStationId])

  const totalBaysAcrossStations = useMemo(() => {
    if (selectedStationObj) {
      return selectedStationObj.totalBays
    }
    return (data?.stations || []).reduce((sum, s) => sum + s.totalBays, 0)
  }, [data?.stations, selectedStationObj])

  const revenuePerBay =
    totalBaysAcrossStations > 0 ? Math.round(totalGross / totalBaysAcrossStations) : 0

  const filteredStations = useMemo(() => {
    const stations = data?.stations || []
    if (selectedStationId === "ALL") return stations
    return stations.filter((s) => s.stationId === selectedStationId)
  }, [data?.stations, selectedStationId])

  const totalPages = Math.max(1, Math.ceil(filteredStations.length / STATIONS_PAGE_SIZE))
  const safeCurrentPage = Math.min(currentPage, totalPages)
  const paginatedStations = useMemo(() => {
    const startIdx = (safeCurrentPage - 1) * STATIONS_PAGE_SIZE
    return filteredStations.slice(startIdx, startIdx + STATIONS_PAGE_SIZE)
  }, [filteredStations, safeCurrentPage])

  const activeSortLabel =
    STATION_SORT_OPTIONS.find((opt) => opt.value === sortBy)?.label || "Highest Revenue"

  const exportFinancialCSV = async () => {
    setIsRefreshing(true)
    try {
      if (dateRange === "CUSTOM" && (!customStartDate || !customEndDate)) {
        toast.error("Please select start and end dates to export custom range")
        return
      }
      const blob = await analyticsApi.exportOwnerAnalytics(
        dateRange,
        selectedStationId,
        selectedYear,
        selectedMonth,
        customStartDate,
        customEndDate
      )

      const url = window.URL.createObjectURL(blob)
      const link = document.createElement("a")
      link.href = url
      link.setAttribute(
        "download",
        `owner-financial-statement-${dateRange.toLowerCase()}-${Date.now()}.csv`
      )
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      toast.success("Financial statement exported successfully!")
    } catch {
      toast.error("Failed to export financial statement")
    } finally {
      setIsRefreshing(false)
    }
  }

  const statItems: StatItem[] = [
    {
      id: "owner-gross-revenue",
      label: "Total Gross Billings",
      value: `₹${totalGross.toLocaleString()}`,
      variant: "primary",
      icon: TrendingUp,
      description: selectedStationObj
        ? `Total billings at ${selectedStationObj.name}`
        : "Total invoice volume before deductions",
      onClick: () => navigate(APP_ROUTES.OWNER.FINANCIAL_RECORDS),
    },
    {
      id: "owner-net-earnings",
      label: "Net Take-Home Earnings",
      value: `₹${netEarnings.toLocaleString()}`,
      variant: "emerald",
      icon: Wallet,
      description: "Actual take-home earnings",
      onClick: () => navigate(APP_ROUTES.OWNER.FINANCIAL_RECORDS),
    },
    {
      id: "owner-platform-fee",
      label: "Platform Fees",
      value: `₹${platformFee.toLocaleString()}`,
      variant: "amber",
      icon: ReceiptText,
      description: "Actual fees deducted",
      onClick: () => navigate(APP_ROUTES.OWNER.FINANCIAL_RECORDS),
    },
    {
      id: "owner-aov",
      label: "Average Ticket Size (AOV)",
      value: `₹${avgOrderValue.toLocaleString()}`,
      variant: "blue",
      icon: BadgeIndianRupee,
      description: `Across ${totalBookings.toLocaleString()} completed washes`,
      onClick: () => navigate(APP_ROUTES.OWNER.BOOKINGS),
    },
    {
      id: "owner-yield-bay",
      label: "Financial Yield / Bay",
      value: `₹${revenuePerBay.toLocaleString()}`,
      variant: "default",
      icon: CreditCard,
      description: selectedStationObj
        ? `Across ${totalBaysAcrossStations} configured bay${totalBaysAcrossStations === 1 ? "" : "s"}`
        : `Across ${totalBaysAcrossStations} active washing bays across portfolio`,
      onClick: () => navigate(APP_ROUTES.OWNER.STATIONS),
    },
  ]

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 pt-2 pb-16 space-y-6 min-h-screen text-left animate-in fade-in duration-300">
      <Breadcrumbs
        items={[{ label: "Owner", path: APP_ROUTES.OWNER.DASHBOARD }, { label: "Analytics" }]}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
        <div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Earnings &amp; Financial Analytics
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1 font-medium">
            Track gross earnings, net payout disbursements, platform commission deductions, profit
            margins, and per-station financial yield
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => fetchAnalyticsData(dateRange, selectedStationId)}
            disabled={isRefreshing || isLoading}
            title="Refresh financial ledger"
            className="px-3.5 py-2.5 rounded-xl border border-border bg-card hover:bg-muted text-foreground font-semibold text-xs transition-all cursor-pointer shrink-0 flex items-center gap-1.5"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin text-primary" : "text-primary"}`}
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={exportFinancialCSV}
            className="flex items-center gap-2 font-semibold px-4.5 py-2.5 rounded-xl transition-all shadow-md select-none bg-primary hover:opacity-90 text-primary-foreground hover:scale-[1.02] active:scale-[0.98] cursor-pointer text-xs sm:text-sm"
          >
            <Download className="w-4 h-4" />
            <span>Export Statement</span>
          </button>
        </div>
      </div>

      <StatsHUD stats={statItems} columns={5} />

      <DateRangeTabs
        activeRange={dateRange}
        onRangeChange={handleDateRangeChange}
        selectedYear={selectedYear}
        onYearChange={(y) =>
          updateParams({ year: y === defaultYear ? null : y }, { resetPage: false })
        }
        selectedMonth={selectedMonth}
        onMonthChange={(m) =>
          updateParams({ month: m === defaultMonth ? null : m }, { resetPage: false })
        }
        startDate={customStartDate}
        onStartDateChange={(d) => updateParams({ start: d || null }, { resetPage: false })}
        endDate={customEndDate}
        onEndDateChange={(d) => updateParams({ end: d || null }, { resetPage: false })}
        allowCustom={true}
        extraSelectFilters={[
          {
            id: "stationId",
            label: "Filter Station",
            value: selectedStationId,
            onChange: handleStationChange,
            options: [
              { label: "All Stations Portfolio", value: "ALL" },
              ...(data?.stations || []).map((s) => ({
                label: `${s.name} (${s.totalBays} Bays)`,
                value: s.stationId,
              })),
            ],
          },
          {
            id: "sortBy",
            label: "Sort Stations",
            value: sortBy,
            onChange: handleSortChange,
            options: STATION_SORT_OPTIONS,
          },
        ]}
      />

      <div className="rounded-3xl border border-border/80 bg-card/65 backdrop-blur-md p-4 sm:p-6 shadow-sm">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
          <div>
            <h3 className="font-bold text-lg text-foreground tracking-tight">
              Station Financial Performance Ledger
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Individual station breakdown including gross sales, completed washes, net earnings,
              and bay yields
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-primary/10 text-primary border border-primary/20">
              Sorted by: {activeSortLabel}
            </span>
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-muted text-muted-foreground border border-border">
              {filteredStations.length} Station{filteredStations.length === 1 ? "" : "s"} Monitored
            </span>
          </div>
        </div>

        <DataTable
          variant="widget"
          columns={[
            {
              id: "rank",
              header: "Rank",
              cell: (st: OwnerStationSummary) => {
                const rank = filteredStations.findIndex((s) => s.stationId === st.stationId) + 1
                return (
                  <span
                    className={`inline-flex items-center justify-center w-7 h-7 rounded-lg text-xs font-black ${
                      rank === 1
                        ? "bg-amber-500/15 text-amber-500 border border-amber-500/30"
                        : "bg-muted text-muted-foreground border border-border"
                    }`}
                  >
                    #{rank}
                  </span>
                )
              },
            },
            {
              id: "name",
              header: "Station Name",
              cell: (st: OwnerStationSummary) => (
                <div className="flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-primary shrink-0" />
                  <span className="font-bold text-foreground">{st.name}</span>
                </div>
              ),
            },
            {
              id: "location",
              header: "Location",
              cell: (st: OwnerStationSummary) => (
                <span className="text-muted-foreground">{st.city || "Kerala"}</span>
              ),
            },
            {
              id: "bays",
              header: "Service Bays",
              cell: (st: OwnerStationSummary) => (
                <span className="font-mono font-bold px-2 py-0.5 rounded-md bg-muted text-foreground border border-border/70">
                  {st.totalBays} Bays
                </span>
              ),
            },
            {
              id: "washes",
              header: "Bookings",
              cell: (st: OwnerStationSummary) => (
                <span className="font-semibold text-foreground">
                  {st.bookingsCount ?? st.todayBookings}
                </span>
              ),
            },
            {
              id: "completed",
              header: "Completed",
              cell: (st: OwnerStationSummary) => (
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold text-emerald-500">
                    {st.completedBookings ?? 0}
                  </span>
                  {typeof st.completionRate === "number" && (
                    <span className="text-[10px] text-muted-foreground font-mono">
                      ({st.completionRate}%)
                    </span>
                  )}
                </div>
              ),
            },
            {
              id: "gross",
              header: "Recognized Revenue (₹)",
              cell: (st: OwnerStationSummary) => (
                <span className="font-bold text-foreground">
                  ₹{(st.totalRevenue || 0).toLocaleString()}
                </span>
              ),
            },
            {
              id: "net",
              header: "Net Take",
              cell: (st: OwnerStationSummary) => (
                <span className="font-bold text-emerald-500">
                  ₹{(st.netSettlementAmount ?? 0).toLocaleString()}
                </span>
              ),
            },
            {
              id: "yield",
              header: "Yield / Bay",
              cell: (st: OwnerStationSummary) => {
                const yieldBay =
                  st.totalBays > 0 ? Math.round((st.totalRevenue || 0) / st.totalBays) : 0
                return <span className="font-bold text-primary">₹{yieldBay.toLocaleString()}</span>
              },
            },
            {
              id: "status",
              header: "Status",
              cell: (st: OwnerStationSummary) => (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    st.isActive
                      ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
                      : "bg-muted text-muted-foreground border border-border"
                  }`}
                >
                  {st.isActive ? "Settled" : "Inactive"}
                </span>
              ),
            },
            {
              id: "actions",
              header: "Actions",
              align: "right",
              cell: () => (
                <button
                  onClick={() => navigate(APP_ROUTES.OWNER.FINANCIAL_RECORDS)}
                  className="px-3 py-1.5 rounded-lg bg-card hover:bg-primary hover:text-primary-foreground text-foreground border border-border font-bold text-xs transition-all cursor-pointer flex items-center gap-1 ml-auto"
                >
                  <span>Ledger</span>
                  <ArrowUpRight className="w-3 h-3" />
                </button>
              ),
            },
          ]}
          data={paginatedStations}
          rowKey={(st) => st.stationId}
          emptyMessage="No station financial records found for the active filter."
          pagination={
            filteredStations.length > STATIONS_PAGE_SIZE
              ? {
                  total: filteredStations.length,
                  page: safeCurrentPage,
                  limit: STATIONS_PAGE_SIZE,
                  totalPages,
                  hasNextPage: safeCurrentPage < totalPages,
                  hasPrevPage: safeCurrentPage > 1,
                }
              : undefined
          }
          onPageChange={(p: number) =>
            updateParams({ page: p === 1 ? null : p }, { resetPage: false })
          }
        />
      </div>
    </div>
  )
}
