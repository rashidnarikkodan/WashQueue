import React, { useState, useRef, useEffect, useMemo, useCallback } from "react"
import { useNavigate } from "react-router-dom"
import { Bell, CheckCheck, Settings } from "lucide-react"

import { useShallow } from "zustand/react/shallow"
import { useNotificationStore } from "../store/notification.store"
import { useAuthStore } from "@/features/auth/store/auth.store"
import { ROLE, VIEW_MODE } from "@/shared/constants/role.const"
import type { NotificationDto, NotificationType } from "@/shared/types/notification.types"
import type { NotificationTabType } from "../types"

import { NotificationHeader } from "./NotificationHeader"
import { NotificationFilterTabs } from "./NotificationFilterTabs"
import { NotificationItemCard } from "./NotificationItemCard"
import { NotificationSkeletonList } from "./NotificationSkeletonList"
import { NotificationEmptyState } from "./NotificationEmptyState"
import { getSocketClient } from "@/shared/services/socket.client"
import { SOCKET_EVENTS } from "@/shared/constants/socket.const"
import { playNotificationSound } from "@/shared/utils/notificationSound"

export function NotificationDropdown() {
  const navigate = useNavigate()
  const { user, activeViewMode } = useAuthStore(
    useShallow((s) => ({ user: s.user, activeViewMode: s.activeViewMode }))
  )
  const {
    notifications,
    unreadCount,
    isLoading,
    ensureInitialized,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    markAsActioned,
    addNotification,
  } = useNotificationStore(
    useShallow((s) => ({
      notifications: s.notifications,
      unreadCount: s.unreadCount,
      isLoading: s.isLoading,
      ensureInitialized: s.ensureInitialized,
      fetchNotifications: s.fetchNotifications,
      markAsRead: s.markAsRead,
      markAllAsRead: s.markAllAsRead,
      markAsActioned: s.markAsActioned,
      addNotification: s.addNotification,
    }))
  )

  const [isOpen, setIsOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState<NotificationTabType>("all")

  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (user?.id) {
      ensureInitialized(user.id)
    }
  }, [user?.id, ensureInitialized])

  const loadData = useCallback(() => {
    const typeFilter = activeTab !== "all" ? (activeTab as NotificationType) : undefined

    fetchNotifications({
      isRead: false,
      type: typeFilter,
      limit: 30,
    })
  }, [activeTab, fetchNotifications])

  useEffect(() => {
    if (isOpen) {
      loadData()
    }
  }, [isOpen, loadData])

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const filteredNotifications = useMemo(() => {
    const unreadOnly = notifications.filter((n) => !n.isRead)
    if (!searchQuery.trim()) return unreadOnly

    const q = searchQuery.toLowerCase()
    return unreadOnly.filter(
      (n) => n.title.toLowerCase().includes(q) || n.message.toLowerCase().includes(q)
    )
  }, [notifications, searchQuery])

  const parseNotificationData = (raw: string | undefined): Record<string, unknown> => {
    if (!raw) return {}
    try {
      if (typeof raw === "object") return raw as Record<string, unknown>
      return JSON.parse(raw)
    } catch {
      return {}
    }
  }

  const handleNotificationClick = async (n: NotificationDto) => {
    if (!n.isRead) {
      await markAsRead(n.id)
    }

    if (n.actionType === "NAVIGATE") {
      const data = parseNotificationData(n.data)
      setIsOpen(false)

      if (typeof data.url === "string") {
        navigate(data.url)
        return
      }

      if (n.type === "BOOKING") {
        const basePath =
          user?.role === ROLE.ADMIN
            ? "/admin/bookings"
            : activeViewMode === VIEW_MODE.OWNER
              ? "/owner/bookings"
              : activeViewMode === VIEW_MODE.MANAGER
                ? "/manager/bookings"
                : "/bookings"
        navigate(data.bookingId ? `${basePath}/${data.bookingId}` : basePath)
      } else if (n.type === "QUEUE") {
        if (user?.role === ROLE.ADMIN) {
          navigate("/admin/queues")
        } else if (activeViewMode === VIEW_MODE.OWNER) {
          navigate("/owner/queues")
        } else if (activeViewMode === VIEW_MODE.MANAGER) {
          navigate("/manager/queue")
        } else {
          navigate("/queue")
        }
      } else if (n.type === "PAYMENT") {
        if (user?.role === ROLE.ADMIN) {
          navigate("/admin/settlements")
        } else if (activeViewMode === VIEW_MODE.OWNER) {
          navigate("/owner/financial-records")
        } else {
          navigate("/wallet")
        }
      }
    }
  }

  const handleActionClick = async (e: React.MouseEvent, n: NotificationDto) => {
    e.stopPropagation()
    await markAsActioned(n.id)
    handleNotificationClick(n)
  }

  const handleMarkAsRead = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation()
    await markAsRead(id)
  }

  useEffect(() => {
    const socket = getSocketClient()

    function handleNewNotification(notification: NotificationDto) {
      addNotification(notification)
      playNotificationSound()
    }

    socket.on(SOCKET_EVENTS.NOTIFICATION_RECEIVED, handleNewNotification)

    return () => {
      socket.off(SOCKET_EVENTS.NOTIFICATION_RECEIVED, handleNewNotification)
    }
  }, [addNotification])

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className={`relative flex h-9 w-9 items-center justify-center rounded-full border transition-colors cursor-pointer ${
          unreadCount > 0
            ? "border-primary/40 bg-primary/10 text-primary hover:bg-primary/20"
            : "border-border bg-card hover:bg-muted/50 text-muted-foreground hover:text-foreground"
        }`}
        aria-label="View notifications"
        title="Notifications"
      >
        <Bell className="h-4.5 w-4.5" />
        {unreadCount > 0 && (
          <span className="absolute top-0.5 right-0.5 flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-primary opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-primary" />
          </span>
        )}
      </button>

      {isOpen && (
        <>
          {/* Mobile backdrop */}
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 sm:hidden"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

          <div className="fixed inset-x-3 top-14 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-3 w-auto sm:w-[450px] md:w-[500px] max-w-lg mx-auto sm:mx-0 origin-top rounded-2xl border border-border bg-card shadow-2xl ring-1 ring-black/5 focus:outline-none overflow-hidden z-50 flex flex-col max-h-[82vh] animate-in fade-in slide-in-from-top-3 duration-200">
            <div className="flex flex-col p-3 sm:p-6 pb-2 sm:pb-4 gap-2 sm:gap-4 border-b border-border/40">
              <NotificationHeader
                unreadCount={unreadCount}
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                onMarkAllAsRead={markAllAsRead}
                onClose={() => setIsOpen(false)}
              />
              <NotificationFilterTabs activeTab={activeTab} onTabChange={setActiveTab} />
            </div>

            <div className="flex-1 overflow-y-auto p-3.5 sm:p-6 py-2.5 sm:py-4 space-y-2.5 sm:space-y-4 max-h-[450px]">
              {isLoading ? (
                <NotificationSkeletonList count={3} />
              ) : filteredNotifications.length > 0 ? (
                filteredNotifications.map((n) => (
                  <NotificationItemCard
                    key={n.id}
                    notification={n}
                    onClick={handleNotificationClick}
                    onActionClick={handleActionClick}
                    onMarkAsRead={handleMarkAsRead}
                  />
                ))
              ) : (
                <NotificationEmptyState />
              )}
            </div>

            <div className="flex items-center justify-between px-3.5 sm:px-6 py-2.5 sm:py-4 border-t border-border/40 bg-muted/20">
              <button
                type="button"
                onClick={markAllAsRead}
                disabled={unreadCount === 0 && filteredNotifications.length === 0}
                className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-bold text-muted-foreground hover:text-primary transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <CheckCheck className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                Mark All
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsOpen(false)
                  if (user?.role === ROLE.ADMIN) {
                    navigate("/admin/notifications")
                  } else if (activeViewMode === VIEW_MODE.CUSTOMER) {
                    navigate("/notifications")
                  } else if (activeViewMode === VIEW_MODE.OWNER) {
                    navigate("/owner/notifications")
                  } else if (activeViewMode === VIEW_MODE.MANAGER) {
                    navigate("/manager/notifications")
                  } else {
                    navigate("/notifications")
                  }
                }}
                className="flex items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs font-bold text-muted-foreground hover:text-primary transition-colors cursor-pointer"
              >
                <Settings className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                Notification Center
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default NotificationDropdown
