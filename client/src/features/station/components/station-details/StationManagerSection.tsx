import React, { useState, useEffect } from "react"
import type { Station } from "../../types"
import { useAuthStore } from "@/features/auth/store/auth.store"
import { managerApi } from "@/shared/apis/manager.api"
import type { ManagerListItem, ManagerInvitationItem } from "@/shared/apis/manager.api"
import { InviteManagerModal } from "@/features/owner/components/InviteManagerModal"
import { UpdatePermissionsModal } from "@/features/owner/components/UpdatePermissionsModal"
import ConfirmationModal from "@/shared/components/modals/ConfirmationModal"
import { toast } from "sonner"
import {
  UserCheck,
  UserPlus,
  ShieldCheck,
  Building2,
  Mail,
  AlertCircle,
  Loader2,
  Settings2,
  Ban,
  Trash2,
  RefreshCw,
  XCircle,
  Crown,
} from "lucide-react"

interface StationManagerSectionProps {
  station: Station
  onRefresh: () => Promise<void>
  isOwner?: boolean
}

export const StationManagerSection: React.FC<StationManagerSectionProps> = ({
  station,
  onRefresh,
  isOwner = true,
}) => {
  const user = useAuthStore((state) => state.user)

  const [loading, setLoading] = useState(false)
  const [managerAssignment, setManagerAssignment] = useState<ManagerListItem | null>(null)
  const [pendingInvitation, setPendingInvitation] = useState<ManagerInvitationItem | null>(null)

  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false)
  const [isEditPermissionsModalOpen, setIsEditPermissionsModalOpen] = useState(false)
  const [isSubmittingAction, setIsSubmittingAction] = useState(false)

  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean
    title: string
    message: string
    confirmText: string
    confirmVariant: "danger" | "warning" | "primary" | "success"
    onConfirm: () => Promise<void>
  }>({
    isOpen: false,
    title: "",
    message: "",
    confirmText: "Confirm",
    confirmVariant: "primary",
    onConfirm: async () => {},
  })

  const loadManagerData = async () => {
    if (!station?.id || !isOwner) return
    try {
      setLoading(true)
      const [mgrRes, invRes] = await Promise.all([
        managerApi.getOwnerManagers({ stationId: station.id }),
        managerApi.getOwnerInvitations(),
      ])

      const assigned = (mgrRes.managers || []).find((m) => m.stationId === station.id) || null
      const pending =
        (invRes || []).find((inv) => inv.stationId === station.id && inv.status === "PENDING") ||
        null

      setManagerAssignment(assigned)
      setPendingInvitation(pending)
    } catch {
      setManagerAssignment(null)
      setPendingInvitation(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (!station?.id || !isOwner) return
    let isMounted = true

    const fetchData = async () => {
      try {
        setLoading(true)
        const [mgrRes, invRes] = await Promise.all([
          managerApi.getOwnerManagers({ stationId: station.id }),
          managerApi.getOwnerInvitations(),
        ])

        if (!isMounted) return
        const assigned = (mgrRes.managers || []).find((m) => m.stationId === station.id) || null
        const pending =
          (invRes || []).find((inv) => inv.stationId === station.id && inv.status === "PENDING") ||
          null

        setManagerAssignment(assigned)
        setPendingInvitation(pending)
      } catch {
        setManagerAssignment(null)
        setPendingInvitation(null)
      } finally {
        if (isMounted) setLoading(false)
      }
    }

    void Promise.resolve().then(async () => {
      if (!isMounted) return
      await fetchData()
    })

    return () => {
      isMounted = false
    }
  }, [station?.id, isOwner])

  if (!isOwner) return null

  const isSelfManager =
    station.managerId === user?.id ||
    (managerAssignment && managerAssignment.managerUserId === user?.id)

  const handleSelfAssign = async () => {
    try {
      setIsSubmittingAction(true)
      await managerApi.selfAssignManager(station.id)
      await loadManagerData()
      await onRefresh()
      await useAuthStore.getState().refreshUser()
      toast.success("Assigned yourself as manager for this station!")
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } }; message?: string }
      toast.error(
        errorObj?.response?.data?.message || errorObj?.message || "Failed to self-assign as manager"
      )
    } finally {
      setIsSubmittingAction(false)
    }
  }

  const handleRemoveManager = () => {
    if (!managerAssignment) return
    const targetAssignment = managerAssignment
    setConfirmModal({
      isOpen: true,
      title: "Remove Station Manager",
      message: `Are you sure you want to remove manager assignment for "${managerAssignment.managerName || managerAssignment.managerEmail}"?`,
      confirmText: "Remove Manager",
      confirmVariant: "danger",
      onConfirm: async () => {
        setIsSubmittingAction(true)
        try {
          setManagerAssignment(null)
          await managerApi.removeManager(targetAssignment.assignmentId)
          await useAuthStore.getState().refreshUser()
          toast.success("Station manager removed successfully")
        } catch (err: unknown) {
          const errorObj = err as { response?: { data?: { message?: string } } }
          setManagerAssignment(targetAssignment)
          toast.error(errorObj?.response?.data?.message || "Failed to remove manager")
        } finally {
          setIsSubmittingAction(false)
          setConfirmModal((prev) => ({ ...prev, isOpen: false }))
        }
      },
    })
  }

  const handleToggleSuspend = () => {
    if (!managerAssignment) return
    const isSuspended = managerAssignment.status === "SUSPENDED"
    const targetStatus = isSuspended ? "ACTIVE" : "SUSPENDED"
    setConfirmModal({
      isOpen: true,
      title: isSuspended ? "Reactivate Manager" : "Suspend Manager",
      message: `Are you sure you want to ${isSuspended ? "reactivate" : "suspend"} manager "${managerAssignment.managerName || managerAssignment.managerEmail}"?`,
      confirmText: isSuspended ? "Reactivate" : "Suspend",
      confirmVariant: isSuspended ? "success" : "warning",
      onConfirm: async () => {
        setIsSubmittingAction(true)
        try {
          setManagerAssignment((prev) => (prev ? { ...prev, status: targetStatus } : null))
          if (isSuspended) {
            await managerApi.reactivateManager(managerAssignment.assignmentId)
            toast.success("Manager reactivated successfully")
          } else {
            await managerApi.suspendManager(managerAssignment.assignmentId)
            toast.success("Manager suspended successfully")
          }
        } catch (err: unknown) {
          const errorObj = err as { response?: { data?: { message?: string } } }
          setManagerAssignment((prev) =>
            prev ? { ...prev, status: managerAssignment.status } : null
          )
          toast.error(errorObj?.response?.data?.message || "Failed to update manager status")
        } finally {
          setIsSubmittingAction(false)
          setConfirmModal((prev) => ({ ...prev, isOpen: false }))
        }
      },
    })
  }

  const handleCancelInvitation = () => {
    if (!pendingInvitation) return
    const targetInvitation = pendingInvitation
    setConfirmModal({
      isOpen: true,
      title: "Cancel Manager Invitation",
      message: `Are you sure you want to cancel invitation sent to ${pendingInvitation.email}?`,
      confirmText: "Cancel Invitation",
      confirmVariant: "danger",
      onConfirm: async () => {
        setIsSubmittingAction(true)
        try {
          setPendingInvitation(null)
          await managerApi.cancelInvitation(targetInvitation.id)
          toast.success("Invitation cancelled successfully")
        } catch (err: unknown) {
          const errorObj = err as { response?: { data?: { message?: string } } }
          setPendingInvitation(targetInvitation)
          toast.error(errorObj?.response?.data?.message || "Failed to cancel invitation")
        } finally {
          setIsSubmittingAction(false)
          setConfirmModal((prev) => ({ ...prev, isOpen: false }))
        }
      },
    })
  }

  const handleResendInvitation = async () => {
    if (!pendingInvitation) return
    try {
      setIsSubmittingAction(true)
      await managerApi.resendInvitation(pendingInvitation.id)
      toast.success(`Invitation email resent to ${pendingInvitation.email}!`)
    } catch (err: unknown) {
      const errorObj = err as { response?: { data?: { message?: string } } }
      toast.error(errorObj?.response?.data?.message || "Failed to resend invitation")
    } finally {
      setIsSubmittingAction(false)
    }
  }

  return (
    <div className="p-6 rounded-xl bg-card border border-border shadow-sm space-y-5 text-foreground">
      <div className="flex items-center justify-between border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <UserCheck className="w-5 h-5 text-primary shrink-0" />
          <div>
            <h2 className="text-lg font-bold text-foreground tracking-tight">Station Manager</h2>
            <p className="text-xs text-muted-foreground">
              Oversee bay operations and live queue for this station
            </p>
          </div>
        </div>

        {loading && <Loader2 className="w-5 h-5 animate-spin text-primary shrink-0" />}
      </div>

      {managerAssignment ? (
        <div className="space-y-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-foreground text-base">
                {managerAssignment.managerName || "Station Manager"}
              </span>
              {isSelfManager && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-primary/15 text-primary">
                  <Crown className="w-3 h-3" />
                  You (Owner)
                </span>
              )}
              <span
                className={`px-2 py-0.5 rounded-md text-[11px] font-semibold uppercase tracking-wide ${
                  managerAssignment.status === "ACTIVE"
                    ? "bg-success/15 text-success"
                    : "bg-warning/15 text-warning"
                }`}
              >
                {managerAssignment.status}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <Mail className="w-3.5 h-3.5" />
              <span>{managerAssignment.managerEmail}</span>
              {managerAssignment.managerPhone && <span>• {managerAssignment.managerPhone}</span>}
            </div>
          </div>

          {managerAssignment.permissions && managerAssignment.permissions.length > 0 && (
            <div className="space-y-2">
              <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                Granted Operational Permissions ({managerAssignment.permissions.length})
              </span>
              <div className="flex flex-wrap gap-1.5">
                {managerAssignment.permissions.map((perm) => (
                  <span
                    key={perm}
                    className="px-2.5 py-1 rounded-md text-xs font-medium bg-muted text-foreground"
                  >
                    {perm.replace(/_/g, " ")}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-border flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setIsEditPermissionsModalOpen(true)}
              className="px-4 py-2.5 rounded-lg bg-muted hover:bg-muted/80 text-xs font-semibold text-foreground transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Settings2 className="w-4 h-4 text-primary" />
              <span>Permissions</span>
            </button>

            <button
              onClick={() => setIsInviteModalOpen(true)}
              className="px-4 py-2.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-xs font-semibold text-primary transition-colors flex items-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Replace Manager</span>
            </button>

            {!isSelfManager && (
              <>
                <button
                  onClick={handleToggleSuspend}
                  disabled={isSubmittingAction}
                  className="px-4 py-2.5 rounded-lg bg-warning/10 hover:bg-warning/20 text-warning text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Ban className="w-4 h-4" />
                  <span>
                    {managerAssignment.status === "SUSPENDED"
                      ? "Reactivate Manager"
                      : "Suspend Manager"}
                  </span>
                </button>

                <button
                  onClick={handleRemoveManager}
                  disabled={isSubmittingAction}
                  className="px-4 py-2.5 rounded-lg bg-destructive/10 hover:bg-destructive/20 text-destructive text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Remove Manager</span>
                </button>
              </>
            )}
          </div>
        </div>
      ) : pendingInvitation ? (
        <div className="space-y-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-foreground text-base">Invitation Pending</span>
              <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-warning/15 text-warning">
                Awaiting Acceptance
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-muted-foreground">
              <Mail className="w-3.5 h-3.5" />
              <span>
                Invited: <strong className="text-foreground">{pendingInvitation.email}</strong>
              </span>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex flex-wrap items-center gap-2.5">
            {pendingInvitation.token && (
              <button
                onClick={() => {
                  const link = `${window.location.origin}/accept-invitation?token=${pendingInvitation.token}`
                  navigator.clipboard.writeText(link)
                  toast.success("Invitation link copied to clipboard!")
                }}
                className="px-4 py-2.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer"
              >
                <span>Copy Invite Link</span>
              </button>
            )}

            <button
              onClick={handleResendInvitation}
              disabled={isSubmittingAction}
              className="px-4 py-2.5 rounded-lg bg-warning/10 hover:bg-warning/20 text-warning font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Resend Email</span>
            </button>

            <button
              onClick={handleCancelInvitation}
              disabled={isSubmittingAction}
              className="px-4 py-2.5 rounded-lg bg-destructive/10 hover:bg-destructive/20 text-destructive font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <XCircle className="w-4 h-4" />
              <span>Cancel Invitation</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
            <div className="space-y-1">
              <h3 className="text-base font-bold text-foreground">No Manager Assigned</h3>
              <p className="text-xs text-muted-foreground leading-relaxed max-w-lg">
                Each station requires a manager to control live queue status and process booking
                arrivals.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <button
              onClick={() => setIsInviteModalOpen(true)}
              disabled={isSubmittingAction}
              className="px-5 py-2.5 rounded-lg bg-primary text-primary-foreground font-semibold text-xs hover:opacity-90 transition-opacity flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <UserPlus className="w-4 h-4" />
              <span>Invite Manager</span>
            </button>

            <button
              onClick={handleSelfAssign}
              disabled={Boolean(isSubmittingAction || isSelfManager)}
              className="px-5 py-2.5 rounded-lg border border-primary/40 bg-primary/10 hover:bg-primary/20 text-primary font-semibold text-xs transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Building2 className="w-4 h-4" />
              <span>Assign Myself</span>
            </button>
          </div>
        </div>
      )}

      <InviteManagerModal
        isOpen={isInviteModalOpen}
        stationId={station.id}
        stationName={station.name}
        onClose={() => setIsInviteModalOpen(false)}
        onSuccess={async () => {
          await loadManagerData()
          await onRefresh()
        }}
      />

      {managerAssignment && (
        <UpdatePermissionsModal
          isOpen={isEditPermissionsModalOpen}
          manager={managerAssignment}
          onClose={() => setIsEditPermissionsModalOpen(false)}
          onSuccess={async () => {
            await loadManagerData()
            await onRefresh()
          }}
        />
      )}

      <ConfirmationModal
        isOpen={confirmModal.isOpen}
        onClose={() => setConfirmModal((prev) => ({ ...prev, isOpen: false }))}
        onConfirm={confirmModal.onConfirm}
        title={confirmModal.title}
        message={confirmModal.message}
        confirmText={confirmModal.confirmText}
        confirmVariant={confirmModal.confirmVariant}
        isLoading={isSubmittingAction}
      />
    </div>
  )
}
