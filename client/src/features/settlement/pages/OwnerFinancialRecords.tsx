import { useEffect, useState, useMemo, useCallback, useRef } from "react"
import { useUrlListingParams } from "@/shared/hooks/useUrlListingParams"
import { CheckCircle, Clock, AlertCircle, RefreshCw, Eye, TrendingUp, Receipt } from "lucide-react"
import { toast } from "sonner"
import Breadcrumbs from "@/shared/components/ui/Breadcrumbs"
import { SettlementStatusBadge } from "@/shared/components/badges"
import {
  settlementApi,
  type Settlement,
  type OwnerEarningsSummary,
} from "@/shared/apis/settlement.api"
import { SettlementDetailModal } from "../../owner/components/SettlementDetailModal"
import { APP_ROUTES } from "@/shared/constants/appRoutes.const"
import { getSocketClient } from "@/shared/services/socket.client"
import { SOCKET_EVENTS } from "@/shared/constants/socket.const"
import { StatsHUD, type StatItem } from "@/shared/components/stats"
import {
  DataTable,
  DataTableToolbar,
  type Column,
  type TabConfig,
  type SelectFilter,
  type PaginationMeta,
} from "@/shared/components/data-table"

const SETTLEMENT_TABS: TabConfig[] = [
  { id: "ALL", label: "All Settlements" },
  { id: "PENDING", label: "Pending", activeColor: "border-amber-500 text-amber-500" },
  { id: "HELD", label: "Held", activeColor: "border-purple-500 text-purple-500" },
  { id: "PROCESSED", label: "Processed", activeColor: "border-emerald-500 text-emerald-500" },
  { id: "FAILED", label: "Failed", activeColor: "border-rose-500 text-rose-500" },
]

export default function OwnerFinancialRecords() {
  const { getParam, getPageParam, getLimitParam, updateParams } = useUrlListingParams()
  const dateFilter = getParam("date", "ALL")
  const statusFilter = getParam("status", "ALL")
  const searchQuery = getParam("q", "")
  const currentPage = getPageParam("page", 1)
  const limit = getLimitParam(10)

  const [summary, setSummary] = useState<OwnerEarningsSummary | null>(null)
  const [settlements, setSettlements] = useState<Settlement[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [paginationMeta, setPaginationMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  })
  const latestRequestRef = useRef(0)

  const [selectedSettlement, setSelectedSettlement] = useState<Settlement | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  // Calculate start/end dates from filter
  const dateParams = useMemo(() => {
    if (dateFilter === "7_DAYS") {
      const start = new Date()
      start.setDate(start.getDate() - 7)
      return { startDate: start.toISOString() }
    }
    if (dateFilter === "30_DAYS") {
      const start = new Date()
      start.setDate(start.getDate() - 30)
      return { startDate: start.toISOString() }
    }
    return {}
  }, [dateFilter])

  // Fetch summary
  const fetchSummary = useCallback(async () => {
    try {
      const data = await settlementApi.getOwnerSummary(dateParams)
      setSummary(data)
    } catch {
      toast.error("Failed to load earnings summary")
    }
  }, [dateParams])

  // Fetch settlements based on active status tab and filters
  const fetchData = useCallback(async () => {
    const requestId = ++latestRequestRef.current
    setIsLoading(true)
    try {
      const res = await settlementApi.getOwnerSettlements({
        status: statusFilter === "ALL" ? undefined : statusFilter,
        search: searchQuery.trim() || undefined,
        page: currentPage,
        limit,
        ...dateParams,
      })
      if (latestRequestRef.current !== requestId) return
      setSettlements(res.data)
      setPaginationMeta({
        total: res.pagination.total,
        page: res.pagination.page,
        limit: res.pagination.limit,
        totalPages: res.pagination.totalPages,
        hasNextPage: res.pagination.page < res.pagination.totalPages,
        hasPrevPage: res.pagination.page > 1,
      })
      setLoadError(null)
    } catch {
      if (latestRequestRef.current !== requestId) return
      const message = "Failed to load settlement records"
      setLoadError(message)
      toast.error(message)
    } finally {
      if (latestRequestRef.current === requestId) setIsLoading(false)
    }
  }, [dateParams, statusFilter, searchQuery, currentPage, limit])

  useEffect(() => {
    let ignore = false
    void Promise.resolve().then(async () => {
      if (ignore) return
      await fetchSummary()
    })
    return () => {
      ignore = true
    }
  }, [fetchSummary])

  useEffect(() => {
    let ignore = false
    void Promise.resolve().then(async () => {
      if (ignore) return
      await fetchData()
    })
    return () => {
      ignore = true
    }
  }, [fetchData])

  useEffect(() => {
    const socket = getSocketClient()
    if (!socket) return

    const handleSettlementUpdate = (payload?: {
      settlementId?: string
      status?: Settlement["status"]
      failureReason?: string
      processedAt?: string | null
    }) => {
      if (payload?.settlementId && payload?.status) {
        setSelectedSettlement((prev) =>
          prev && prev.id === payload.settlementId
            ? {
                ...prev,
                status: payload.status!,
                failureReason: payload.failureReason ?? prev.failureReason,
                processedAt: payload.processedAt ?? prev.processedAt,
              }
            : prev
        )
      }
      void fetchSummary()
      void fetchData()
    }

    socket.on(SOCKET_EVENTS.SETTLEMENT_UPDATED, handleSettlementUpdate)
    socket.on("reconnect", handleSettlementUpdate)

    return () => {
      socket.off(SOCKET_EVENTS.SETTLEMENT_UPDATED, handleSettlementUpdate)
      socket.off("reconnect", handleSettlementUpdate)
    }
  }, [fetchSummary, fetchData])

  const handleRefresh = () => {
    fetchSummary()
    fetchData()
  }

  const handlePageChange = (page: number) => {
    updateParams({ page }, { resetPage: false })
  }

  const handleStatusTabChange = (tabId: string) => {
    updateParams({ status: tabId === "ALL" ? null : tabId })
  }

  const handleSearchChange = (q: string) => {
    updateParams({ q }, { replace: true })
  }

  const handleDateFilterChange = (val: string) => {
    updateParams({ date: val === "ALL" ? null : val })
  }

  const statItems: StatItem[] = [
    {
      id: "net-earnings",
      label: "Net Earnings",
      value: `₹${(summary?.totalNetEarnings || 0).toFixed(2)}`,
      variant: "emerald",
      icon: TrendingUp,
      description: `From ₹${(summary?.totalGrossRevenue || 0).toFixed(2)} gross`,
    },
    {
      id: "paid-out",
      label: "Paid Out",
      value: `₹${(summary?.settledAmount || 0).toFixed(2)}`,
      variant: "blue",
      icon: CheckCircle,
      description: "Directly deposited",
    },
    {
      id: "pending",
      label: "Pending Transfers",
      value: `₹${(summary?.pendingAmount || 0).toFixed(2)}`,
      variant: "amber",
      icon: Clock,
      description: "Queued for transfer",
    },
    {
      id: "failed",
      label: "Failed Payouts",
      value: `₹${(summary?.failedAmount || 0).toFixed(2)}`,
      variant: "rose",
      icon: AlertCircle,
      description: "Requires attention",
    },
    {
      id: "platform-fee",
      label: "Platform Fee (10%)",
      value: `₹${(summary?.totalPlatformCommission || 0).toFixed(2)}`,
      variant: "default",
      icon: Receipt,
      description: `${summary?.completedBookingsCount || 0} washes completed`,
    },
  ]

  const selectFilters: SelectFilter[] = [
    {
      id: "dateRange",
      label: "Date Range",
      value: dateFilter,
      onChange: handleDateFilterChange,
      options: [
        { label: "All Time", value: "ALL" },
        { label: "Last 30 Days", value: "30_DAYS" },
        { label: "Last 7 Days", value: "7_DAYS" },
      ],
    },
  ]

  const settlementColumns: Column<Settlement>[] = [
    {
      id: "createdAt",
      header: "Date",
      cell: (s) => (
        <span className="text-xs text-muted-foreground whitespace-nowrap">
          {new Date(s.createdAt).toLocaleDateString()}
        </span>
      ),
    },
    {
      id: "bookingNumber",
      header: "Booking #",
      cell: (s) => (
        <span className="font-mono font-semibold text-foreground whitespace-nowrap">
          {s.bookingNumber || s.bookingId.slice(0, 10)}
        </span>
      ),
    },
    {
      id: "stationName",
      header: "Station",
      cell: (s) => (
        <span className="text-foreground font-medium whitespace-nowrap">
          {s.stationName || "Station"}
        </span>
      ),
    },
    {
      id: "totalAmount",
      header: "Gross Total",
      cell: (s) => (
        <span className="font-semibold text-foreground whitespace-nowrap">
          ₹{s.totalAmount.toFixed(2)}
        </span>
      ),
    },
    {
      id: "platformCommission",
      header: "Platform Fee",
      cell: (s) => (
        <span className="font-medium text-destructive whitespace-nowrap">
          - ₹{s.platformCommission.toFixed(2)}
        </span>
      ),
    },
    {
      id: "stationSettlementAmount",
      header: "Net Settlement",
      cell: (s) => (
        <span className="font-bold text-emerald-500 whitespace-nowrap">
          ₹{s.stationSettlementAmount.toFixed(2)}
        </span>
      ),
    },
    {
      id: "status",
      header: "Status",
      cell: (s) => <SettlementStatusBadge status={s.status} />,
    },
    {
      id: "payoutId",
      header: "Payout Ref",
      cell: (s) => (
        <span className="font-mono text-xs text-muted-foreground whitespace-nowrap truncate max-w-30 block">
          {s.razorpayPayoutId || s.payoutId || "—"}
        </span>
      ),
    },
    {
      id: "actions",
      header: "Actions",
      align: "right",
      cell: (s) => (
        <button
          onClick={() => {
            setSelectedSettlement(s)
            setIsModalOpen(true)
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-muted/40 hover:bg-muted text-xs font-bold tracking-wide transition-all cursor-pointer hover:text-primary whitespace-nowrap"
        >
          <Eye className="w-3.5 h-3.5" /> Details
        </button>
      ),
    },
  ]

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 pt-2 pb-16 space-y-6 min-h-screen text-left animate-in fade-in duration-300">
      {/* Breadcrumb & Header */}
      <Breadcrumbs
        items={[
          { label: "Owner", path: APP_ROUTES.OWNER.DASHBOARD },
          { label: "Financial Records" },
        ]}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
        <div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Financial Records &amp; Payouts
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1 font-medium">
            Monitor gross booking revenues, platform commission deductions, and bank settlements
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleRefresh}
            className="px-4 py-2.5 rounded-xl border border-border bg-card text-foreground hover:bg-muted font-bold text-xs sm:text-sm flex items-center gap-2 transition-all shadow-xs cursor-pointer"
            title="Refresh Data"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 ${isLoading ? "animate-spin text-primary" : "text-primary"}`}
            />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Stats HUD Cards */}
      <StatsHUD stats={statItems} columns={5} />

      {/* Management Toolbar */}
      <DataTableToolbar
        searchQuery={searchQuery}
        onSearchChange={handleSearchChange}
        searchLabel="Search Settlements"
        searchPlaceholder="Search booking # or payout ref..."
        tabs={SETTLEMENT_TABS}
        activeTab={statusFilter}
        onTabChange={handleStatusTabChange}
        selectFilters={selectFilters}
      />

      {/* Settlements Table */}
      <DataTable<Settlement>
        columns={settlementColumns}
        data={settlements}
        rowKey={(s) => s.id}
        isLoading={isLoading}
        loadingText="Loading settlement records..."
        errorMsg={loadError}
        emptyMessage="No settlement records found matching current criteria."
        pagination={paginationMeta}
        onPageChange={handlePageChange}
      />

      {/* Statement Detail Modal */}
      <SettlementDetailModal
        settlement={selectedSettlement}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false)
          setSelectedSettlement(null)
        }}
      />
    </div>
  )
}
