import { useState, useEffect, useCallback, useRef } from "react"
import { useUrlListingParams } from "@/shared/hooks/useUrlListingParams"
import { ShieldCheck, CheckCircle2, XCircle, AlertTriangle } from "lucide-react"
import { toast } from "sonner"
import Breadcrumbs from "@/shared/components/ui/Breadcrumbs"
import UserStats from "../components/ui/UserStats"
import { usersApi } from "@/shared/apis/users.api"
import { ownerApi } from "@/shared/apis/owner.api"
import type { User } from "../types"
import type { PaginationMeta } from "@/shared/components/ui/Pagination"
import OnboardingDetailsSummary from "../components/ui/OnboardingDetailsSummary"
import { DataTable, DataTableToolbar } from "@/shared/components/data-table"
import { getOwnerColumns } from "../table/columns"
import { ownerApprovalTabs } from "../table/tabs"

const OwnerApproval = () => {
  const [owners, setOwners] = useState<User[]>([])
  const [selectedOwner, setSelectedOwner] = useState<User | null>(null)
  const { getParam, getPageParam, getLimitParam, updateParams } = useUrlListingParams()
  const [paginationMeta, setPaginationMeta] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 0,
    hasNextPage: false,
    hasPrevPage: false,
  })
  const [stats, setStats] = useState({ total: 0, approved: 0, pending: 0, draft: 0 })
  const [isLoading, setIsLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const [rejectingOwnerId, setRejectingOwnerId] = useState<string | null>(null)
  const [rejectionReasonInput, setRejectionReasonInput] = useState("")

  const searchQuery = getParam("q", "")
  const activeTab = (getParam("tab", "all") as "all" | "pending" | "approved" | "draft") || "all"
  const currentPage = getPageParam("page", 1)
  const limit = getLimitParam(10)

  const latestRequestRef = useRef(0)

  const fetchStats = useCallback(async () => {
    try {
      const allOwnersResponse = await usersApi.getUsers({
        page: 1,
        limit: 100,
        role: "owner",
      })
      const totalCount = allOwnersResponse.users.length
      const approvedCount = allOwnersResponse.users.filter((u: User) => u.isVerified).length
      const pendingCount = allOwnersResponse.users.filter(
        (u: User) => !u.isVerified && (u.onboardingStep ?? 1) >= 3
      ).length
      const draftCount = allOwnersResponse.users.filter(
        (u: User) => !u.isVerified && (u.onboardingStep ?? 1) < 3
      ).length

      setStats({
        total: totalCount,
        approved: approvedCount,
        pending: pendingCount,
        draft: draftCount,
      })
    } catch {
      // Non-critical stats failure
    }
  }, [])

  const fetchOwners = useCallback(async () => {
    const requestId = ++latestRequestRef.current
    setIsLoading(true)
    setErrorMsg(null)
    try {
      const response = await usersApi.getUsers({
        page: currentPage,
        limit,
        role: "owner",
        approvalStatus: activeTab,
        search: searchQuery || undefined,
      })

      if (latestRequestRef.current !== requestId) return
      setOwners(response.users)
      setPaginationMeta(response.pagination)
    } catch (err: unknown) {
      if (latestRequestRef.current !== requestId) return
      setErrorMsg(err instanceof Error ? err.message : "Failed to retrieve owner applications")
    } finally {
      if (latestRequestRef.current === requestId) setIsLoading(false)
    }
  }, [currentPage, limit, searchQuery, activeTab])

  useEffect(() => {
    let ignore = false
    void Promise.resolve().then(async () => {
      if (!ignore) await fetchStats()
    })
    return () => {
      ignore = true
    }
  }, [fetchStats])

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    fetchOwners()
  }, [fetchOwners])

  const setSearchQuery = (q: string) => updateParams({ q }, { replace: true })
  const setActiveTab = (tab: string) => updateParams({ tab: tab === "all" ? null : tab })
  const setCurrentPage = (page: number) => updateParams({ page }, { resetPage: false })

  const handleApprove = async (id: string) => {
    try {
      setOwners((prev) => prev.map((o) => (o.id === id ? { ...o, isVerified: true } : o)))
      await ownerApi.approveOwner(id, true)
      toast.success("Owner approved and activated successfully!")
      if (selectedOwner?.id === id) {
        setSelectedOwner((prev: User | null) => (prev ? { ...prev, isVerified: true } : null))
      }
    } catch (e: unknown) {
      setOwners((prev) => prev.map((o) => (o.id === id ? { ...o, isVerified: false } : o)))
      toast.error(e instanceof Error ? e.message : "Failed to approve owner")
    }
  }

  const handleReject = async (id: string, reason: string) => {
    try {
      setOwners((prev) =>
        prev.map((o) =>
          o.id === id ? { ...o, isVerified: false, onboardingStep: 1, rejectionReason: reason } : o
        )
      )
      await ownerApi.approveOwner(id, false, reason)
      toast.info("Owner application rejected and details reset.")
      if (selectedOwner?.id === id) setSelectedOwner(null)
      setRejectingOwnerId(null)
      setRejectionReasonInput("")
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : "Failed to reject owner")
    }
  }

  const columns = getOwnerColumns((owner) => setSelectedOwner(owner))

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 pt-2 pb-16 space-y-6 min-h-screen text-left animate-in fade-in duration-300">
      <Breadcrumbs
        items={[{ label: "Admin", path: "/admin/dashboard" }, { label: "Owner Verification" }]}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/60">
        <div>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-foreground">
            Owner Verification
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1 font-medium">
            Review onboarding documents and approve station owner applications
          </p>
        </div>
      </div>

      <UserStats
        totalUsers={stats.total}
        activeUsers={stats.approved}
        blockedUsers={stats.pending}
        ownersCount={stats.draft}
        isOwnerApproval={true}
      />

      <DataTableToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchLabel="Search Owners"
        searchPlaceholder="Name or email..."
        tabs={ownerApprovalTabs}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      <DataTable<User>
        columns={columns}
        data={owners}
        rowKey={(u) => u.id}
        isLoading={isLoading}
        loadingText="Fetching owner applications..."
        errorMsg={errorMsg}
        emptyMessage="No owner applications found."
        pagination={paginationMeta}
        onPageChange={setCurrentPage}
      />

      {selectedOwner && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div onClick={() => setSelectedOwner(null)} className="absolute inset-0 cursor-pointer" />
          <div className="relative w-full max-w-lg bg-card border-l border-border/80 h-full flex flex-col shadow-2xl animate-in slide-in-from-right duration-300">
            <div className="p-6 border-b border-border/40 flex items-center justify-between">
              <div className="space-y-1">
                <h2 className="text-xl font-black text-foreground tracking-tight">
                  Onboarding Application
                </h2>
                <p className="text-xs text-muted-foreground font-semibold">
                  Review details and verification documents
                </p>
              </div>
              <button
                onClick={() => setSelectedOwner(null)}
                className="w-8 h-8 rounded-full border border-border/80 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
              >
                &times;
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              <OnboardingDetailsSummary
                details={selectedOwner.onboardingDetails || {}}
                email={selectedOwner.email}
              />
            </div>

            <div className="p-6 border-t border-border/40 flex items-center gap-4 bg-muted/10">
              {!selectedOwner.isVerified ? (
                <>
                  <button
                    onClick={() => handleApprove(selectedOwner.id)}
                    className="flex-grow inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-success text-success-foreground hover:opacity-90 font-black text-xs tracking-wider uppercase transition-all cursor-pointer shadow-lg shadow-success/10"
                  >
                    <CheckCircle2 size={14} />
                    Approve Application
                  </button>
                  <button
                    onClick={() => {
                      setRejectingOwnerId(selectedOwner.id)
                      setRejectionReasonInput("")
                    }}
                    className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-destructive/30 hover:border-destructive bg-destructive/5 hover:bg-destructive/10 text-destructive font-bold text-xs tracking-wider uppercase transition-all cursor-pointer"
                  >
                    <XCircle size={14} />
                    Reject
                  </button>
                </>
              ) : (
                <div className="w-full py-3 border border-success/20 bg-success/5 text-success rounded-xl text-center text-xs font-black uppercase tracking-wider select-none flex items-center justify-center gap-1.5">
                  <ShieldCheck size={16} />
                  Verified &amp; Active
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {rejectingOwnerId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-card border border-border/80 rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-200 text-left">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-destructive/10 border border-destructive/20 text-destructive flex items-center justify-center shrink-0">
                <AlertTriangle size={18} />
              </div>
              <div>
                <h3 className="text-base font-black text-foreground uppercase tracking-wider">
                  Reject Application
                </h3>
                <p className="text-[11px] text-muted-foreground font-semibold">
                  Specify feedback for the car wash partner
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider pl-1">
                  Reason for Rejection
                </label>
                <textarea
                  value={rejectionReasonInput}
                  onChange={(e) => setRejectionReasonInput(e.target.value)}
                  placeholder="e.g. Identity document is blurry, or IFSC code does not match Federal Bank branch name. Please update..."
                  className="w-full h-32 bg-muted/90 text-foreground border border-border/80 rounded-xl p-4 text-sm placeholder-muted-foreground/80 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary/80 transition-all resize-none"
                />
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  onClick={() => setRejectingOwnerId(null)}
                  className="flex-1 py-3 border border-border hover:bg-muted rounded-xl text-xs font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  disabled={!rejectionReasonInput.trim()}
                  onClick={() => handleReject(rejectingOwnerId, rejectionReasonInput.trim())}
                  className="flex-1 py-3 bg-destructive hover:opacity-90 text-destructive-foreground disabled:opacity-50 disabled:cursor-not-allowed rounded-xl text-xs font-black uppercase tracking-wider transition-all cursor-pointer"
                >
                  Reject &amp; Send Email
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default OwnerApproval
