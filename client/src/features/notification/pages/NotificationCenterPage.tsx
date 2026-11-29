import React, { useEffect, useCallback, useMemo } from "react"
import { useNavigate } from "react-router-dom"
import { useUrlListingParams } from "@/shared/hooks/useUrlListingParams"
import { useNotificationStore } from "../store/notification.store"
import { useAuthStore } from "@/features/auth/store/auth.store"
import { ROLE, VIEW_MODE } from "@/shared/constants/role.const"
import type { NotificationDto, NotificationType } from "@/shared/types/notification.types"
import type { TabConfig, SelectFilter } from "@/shared/components/data-table/types"

import DataTableToolbar from "@/shared/components/data-table/DataTableToolbar"
import Pagination from "@/shared/components/ui/Pagination"
import Breadcrumbs from "@/shared/components/ui/Breadcrumbs"
import { APP_ROUTES } from "@/shared/constants/appRoutes.const"
import { NotificationCenterHeader } from "../components/NotificationCenterHeader"
import { NotificationCenterCard } from "../components/NotificationCenterCard"
import { NotificationSkeletonList } from "../components/NotificationSkeletonList"
import { NotificationEmptyState } from "../components/NotificationEmptyState"
import { getSocketClient } from "@/shared/services/socket.client"

const NOTIFICATION_TABS: TabConfig[] = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "BOOKING", label: "Booking Alerts" },
  { id: "QUEUE", label: "Queue Updates" },
  { id: "PAYMENT", label: "Payments & Refunds" },
  { id: "SYSTEM", label: "System Alerts" },
  { id: "archived", label: "Archived" },
]

export function NotificationCenterPage() {
  const navigate = useNavigate()
  const { user, activeViewMode } = useAuthStore()
  const {
    notifications,
    unreadCount,
    total,
    totalPages,
    isLoading,
    fetchNotifications,
    fetchUnreadCount,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    addNotification,
  } = useNotificationStore()

  const { getParam, getPageParam, getNumberParam, updateParams } = useUrlListingParams()

  const activeTab = getParam("tab", "all")
  const searchQuery = getParam("q", "")
  const currentPage = getPageParam("page", 1)
  const limit = getNumberParam("limit", 20, 5, 100)
  const typeFilter = getParam("type", "ALL")
  const statusFilter = getParam("status", "ALL")

  const handleTabChange = (tabId: string) => {
    updateParams({ tab: tabId === "all" ? null : tabId })
  }

  const loadData = useCallback(() => {
    const isArchived = activeTab === "archived" || statusFilter === "ARCHIVED"

    let isRead: boolean | undefined
    if (activeTab === "unread" || statusFilter === "UNREAD") {
      isRead = false
    } else if (statusFilter === "READ") {
      isRead = true
    }

    const type =
      activeTab !== "all" && activeTab !== "unread" && activeTab !== "archived"
        ? (activeTab as NotificationType)
        : typeFilter !== "ALL"
          ? (typeFilter as NotificationType)
          : undefined

    fetchNotifications({
      page: currentPage,
      limit,
      isRead,
      type,
      isDeleted: isArchived,
    })
  }, [activeTab, statusFilter, typeFilter, currentPage, limit, fetchNotifications])

  useEffect(() => {
    loadData()
    fetchUnreadCount()
  }, [loadData, fetchUnreadCount])

  useEffect(() => {
    const socket = getSocketClient()

    function handleNewNotification(notification: NotificationDto) {
      addNotification(notification)
    }

    socket.on("NOTIFICATION_RECEIVED", handleNewNotification)

    return () => {
      socket.off("NOTIFICATION_RECEIVED", handleNewNotification)
    }
  }, [addNotification])

  const filteredNotifications = useMemo(() => {
    if (!searchQuery.trim()) return notifications
    const q = searchQuery.toLowerCase()
    return notifications.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.message.toLowerCase().includes(q) ||
        n.type.toLowerCase().includes(q)
    )
  }, [notifications, searchQuery])

  const selectFilters: SelectFilter[] = [
    {
      id: "typeFilter",
      label: "Category",
      value: typeFilter,
      onChange: (val) => {
        updateParams({ type: val === "ALL" ? null : val })
      },
      options: [
        { label: "All Categories", value: "ALL" },
        { label: "Bookings", value: "BOOKING" },
        { label: "Queue", value: "QUEUE" },
        { label: "Payments", value: "PAYMENT" },
        { label: "System", value: "SYSTEM" },
      ],
    },
    {
      id: "statusFilter",
      label: "Read Status",
      value: statusFilter,
      onChange: (val) => {
        updateParams({ status: val === "ALL" ? null : val })
      },
      options: [
        { label: "All Status", value: "ALL" },
        { label: "Unread Only", value: "UNREAD" },
        { label: "Read Only", value: "READ" },
        { label: "Archived Only", value: "ARCHIVED" },
      ],
    },
  ]

  const handleNotificationClick = async (n: NotificationDto) => {
    if (!n.isRead) {
      await markAsRead(n.id)
    }

    if (n.actionType === "NAVIGATE") {
      let parsedData: Record<string, unknown> = {}
      try {
        if (typeof n.data === "object") parsedData = n.data as Record<string, unknown>
        else if (n.data) parsedData = JSON.parse(n.data)
      } catch {
        /* ignore JSON parse error */
      }

      if (typeof parsedData.url === "string") {
        navigate(parsedData.url)
        return
      }

      const isOwnerMode = activeViewMode === VIEW_MODE.OWNER
      const isManagerMode = activeViewMode === VIEW_MODE.MANAGER

      if (n.type === "BOOKING") {
        if (parsedData.bookingId) {
          const basePath =
            user?.role === ROLE.ADMIN
              ? "/admin/bookings"
              : isOwnerMode
                ? "/owner/bookings"
                : isManagerMode
                  ? "/manager/bookings"
                  : "/bookings"
          navigate(`${basePath}/${parsedData.bookingId}`)
        } else {
          navigate(
            user?.role === ROLE.ADMIN
              ? "/admin/bookings"
              : isOwnerMode
                ? "/owner/bookings"
                : isManagerMode
                  ? "/manager/bookings"
                  : "/bookings"
          )
        }
      } else if (n.type === "QUEUE") {
        if (user?.role === ROLE.ADMIN) {
          navigate("/admin/queues")
        } else if (isOwnerMode) {
          navigate("/owner/queues")
        } else if (isManagerMode) {
          navigate("/manager/queue")
        } else {
          navigate("/queue")
        }
      } else if (n.type === "PAYMENT") {
        if (user?.role === ROLE.ADMIN) {
          navigate("/admin/settlements")
        } else if (isOwnerMode) {
          navigate("/owner/financial-records")
        } else {
          navigate("/wallet")
        }
      }
    }
  }

  const handleMarkAsRead = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    await markAsRead(id)
  }

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    await deleteNotification(id)
  }

  return (
    <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-6 md:px-8 pt-2 pb-16 space-y-6 min-h-screen text-left animate-in fade-in duration-300">
      <Breadcrumbs
        items={[
          {
            label:
              user?.role === ROLE.ADMIN
                ? "Admin"
                : activeViewMode === VIEW_MODE.OWNER
                  ? "Owner"
                  : activeViewMode === VIEW_MODE.MANAGER
                    ? "Manager"
                    : "Home",
            path:
              user?.role === ROLE.ADMIN
                ? APP_ROUTES.ADMIN.DASHBOARD
                : activeViewMode === VIEW_MODE.OWNER
                  ? "/owner/dashboard"
                  : activeViewMode === VIEW_MODE.MANAGER
                    ? "/manager/dashboard"
                    : "/",
          },
          { label: "Notifications" },
        ]}
      />

      {/* Top Header */}
      <NotificationCenterHeader unreadCount={unreadCount} onMarkAllAsRead={markAllAsRead} />

      {/* Search & Filter Toolbar */}
      <DataTableToolbar
        searchQuery={searchQuery}
        onSearchChange={(q) => updateParams({ q }, { replace: true })}
        searchPlaceholder="Search by booking ID, station, or message..."
        searchLabel="Search Notifications"
        tabs={NOTIFICATION_TABS}
        activeTab={activeTab}
        onTabChange={handleTabChange}
        selectFilters={selectFilters}
      />

      {/* Notifications List Card Container */}
      <div className="rounded-3xl border border-border/60 bg-card/70 backdrop-blur-md overflow-hidden shadow-xl">
        {isLoading ? (
          <div className="p-6">
            <NotificationSkeletonList count={5} />
          </div>
        ) : filteredNotifications.length > 0 ? (
          <div className="divide-y divide-border/30">
            {filteredNotifications.map((n) => (
              <NotificationCenterCard
                key={n.id}
                notification={n}
                onClick={handleNotificationClick}
                onMarkAsRead={handleMarkAsRead}
                onDelete={handleDelete}
              />
            ))}
          </div>
        ) : (
          <div className="py-20">
            <NotificationEmptyState />
          </div>
        )}
      </div>

      {/* Pagination Footer */}
      {totalPages > 1 && (
        <div className="p-4 rounded-2xl border border-border/40 bg-card/50 backdrop-blur-md">
          <Pagination
            meta={{
              page: currentPage,
              limit,
              total,
              totalPages,
              hasNextPage: currentPage < totalPages,
              hasPrevPage: currentPage > 1,
            }}
            onPageChange={(p) => updateParams({ page: p }, { resetPage: false })}
            onLimitChange={(l) => {
              updateParams({ limit: l === 20 ? null : l })
            }}
            pageSizeOptions={[10, 20, 50]}
            showFirstLast
          />
        </div>
      )}
    </div>
  )
}

export default NotificationCenterPage
