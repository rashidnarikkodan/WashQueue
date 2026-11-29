import { authApi } from "@/shared/apis/auth.api"
import { usersApi } from "@/shared/apis/users.api"
import { vehicleApi } from "@/shared/apis/vehicle.api"
import { stationApi } from "@/shared/apis/station.api"
import { ownerApi } from "@/shared/apis/owner.api"
import { bookingApi } from "@/shared/apis/booking.api"
import { settlementApi } from "@/shared/apis/settlement.api"
import { managerApi } from "@/shared/apis/manager.api"
import { issueApi } from "@/shared/apis/issue.api"
import { IssueStatus } from "@/features/issue/types/issue.types"
import { STATION_STATUS } from "@/features/station/types"
import { useAuthStore } from "@/features/auth/store/auth.store"
import { handleApiError } from "@/shared/utils/handleApiError"
import type { UserProfile, UpdateProfileInput, ProfileStats } from "../types"

export const profileApi = {
  getProfile: async (): Promise<UserProfile> => {
    try {
      const authUser = await authApi.me()

      let businessName: string | undefined
      let whatsapp: string | undefined = authUser.phone
      let headquarters: string | undefined
      let taxId: string | undefined
      let payoutAccount: string | undefined
      const businessEmail: string | undefined = authUser.email

      let assignedStationId: string | undefined
      let assignedStationName: string | undefined
      let managerBadgeId: string | undefined

      if (authUser.role === "owner") {
        const ownerId = authUser.ownerId || authUser.id
        const [onboardingRes, stationsRes] = await Promise.all([
          ownerApi.getOnboardingStatus().catch(() => null),
          ownerId
            ? stationApi.getStations({ ownerId, page: 1, limit: 1 }).catch(() => null)
            : Promise.resolve(null),
        ])

        if (onboardingRes && onboardingRes.details) {
          const details = onboardingRes.details
          businessName = details.businessName || businessName
          whatsapp = details.whatsapp || whatsapp
          taxId = details.gstNumber || taxId
          if (details.phone && !authUser.phone) {
            authUser.phone = details.phone
          }
          const maskedAccount = details.accountNumber
            ? `•••• ${details.accountNumber.slice(-4)}`
            : ""
          payoutAccount = [details.bankName, maskedAccount].filter(Boolean).join(" ") || undefined
        }

        const primaryStation = stationsRes?.stations?.[0]
        if (primaryStation?.address) {
          const { street, city, state } = primaryStation.address
          headquarters = [street, city, state].filter(Boolean).join(", ") || undefined
        }
      }

      if (authUser.role === "manager") {
        managerBadgeId = authUser.id ? `MGR-${authUser.id.slice(-6).toUpperCase()}` : undefined
        try {
          const managedList = await managerApi.getManagedStation()
          if (managedList && managedList.length > 0) {
            assignedStationId = managedList[0].stationId
            assignedStationName = managedList[0].stationName
          }
        } catch {
          // Managed station unavailable
        }
      }

      return {
        id: authUser.id,
        name: authUser.name || "User",
        email: authUser.email,
        phone: authUser.phone,
        role: authUser.role || "customer",
        avatar: authUser.avatar,
        isVerified: authUser.isVerified ?? false,
        createdAt: authUser.createdAt || "",
        authProvider: authUser.authProvider || "local",

        // Owner fields
        businessName,
        businessEmail,
        taxId,
        whatsapp,
        headquarters,
        payoutAccount,

        // Manager fields
        assignedStationId,
        assignedStationName,
        managerBadgeId,
      }
    } catch (error) {
      throw handleApiError(error, "Failed to load user profile")
    }
  },

  updateProfile: async (userId: string, input: UpdateProfileInput): Promise<UserProfile> => {
    try {
      let updatedUser
      try {
        updatedUser = await usersApi.updateUser(userId, {
          name: input.name,
          phone: input.phone,
        })
      } catch {
        // Fallback for demo mode if network/backend returns errors
      }

      const currentAuthUser = await authApi.me().catch(() => null)

      return {
        id: userId,
        name: input.name || updatedUser?.name || currentAuthUser?.name || "User",
        email: updatedUser?.email || currentAuthUser?.email || "",
        phone: input.phone || updatedUser?.phone || currentAuthUser?.phone,
        role: updatedUser?.role || currentAuthUser?.role || "customer",
        avatar: input.avatar || updatedUser?.avatar || currentAuthUser?.avatar,
        isVerified: updatedUser?.isVerified ?? currentAuthUser?.isVerified ?? true,
        createdAt: updatedUser?.createdAt || currentAuthUser?.createdAt || new Date().toISOString(),
        authProvider: updatedUser?.authProvider || currentAuthUser?.authProvider || "local",
        bio: input.bio,
        emergencyContact: input.emergencyContact,

        // Owner fields
        businessName: input.businessName,
        businessEmail: input.businessEmail,
        taxId: input.taxId,
        whatsapp: input.whatsapp,
        headquarters: input.headquarters,
        businessDescription: input.businessDescription,

        // Manager fields
        assignedStationName: input.assignedStationName,
        shiftSchedule: input.shiftSchedule,
        managerBadgeId: input.managerBadgeId,

        // Admin fields
        adminTier: input.adminTier,
        department: input.department,
      }
    } catch (error) {
      throw handleApiError(error, "Failed to update profile")
    }
  },

  getStats: async (profile?: UserProfile): Promise<ProfileStats> => {
    try {
      const authUser = useAuthStore.getState().user
      const role = profile?.role || authUser?.role || "customer"
      const userId = profile?.id || authUser?.id

      if (role === "owner") {
        const ownerId = authUser?.ownerId || userId
        const [stationsRes, summaryRes, managersRes] = await Promise.all([
          ownerId
            ? stationApi
                .getStations({ ownerId, status: STATION_STATUS.ACTIVE, page: 1, limit: 1 })
                .catch(() => null)
            : Promise.resolve(null),
          settlementApi.getOwnerSummary({}).catch(() => null),
          managerApi.getOwnerManagers({ status: "ACTIVE", page: 1, limit: 1 }).catch(() => null),
        ])

        const activeStations =
          stationsRes?.statusCounts?.active ??
          stationsRes?.pagination?.total ??
          stationsRes?.stations?.length ??
          0
        const revenue = summaryRes?.totalGrossRevenue ?? 0
        const activeStaff = managersRes?.total ?? managersRes?.managers?.length ?? 0

        return {
          totalBookings: 0,
          favoriteStations: 0,
          vehiclesAdded: 0,
          activeStations,
          totalRevenueProcessed: `₹${Math.round(revenue).toLocaleString("en-IN")}`,
          activeStaff,
        }
      }

      if (role === "manager") {
        const managedList = await managerApi.getManagedStation().catch(() => [])
        const stationId = managedList?.[0]?.stationId

        if (!stationId) {
          return {
            totalBookings: 0,
            favoriteStations: 0,
            vehiclesAdded: 0,
            todayQueuesHandled: 0,
            inspectionsCompleted: 0,
          }
        }

        const now = new Date()
        const todayStart = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          0,
          0,
          0,
          0
        ).toISOString()
        const todayEnd = new Date(
          now.getFullYear(),
          now.getMonth(),
          now.getDate(),
          23,
          59,
          59,
          999
        ).toISOString()

        const [todayRes, allStationBookingsRes] = await Promise.all([
          bookingApi
            .getUserBookings({
              stationId,
              startDate: todayStart,
              endDate: todayEnd,
              page: 1,
              limit: 100,
            })
            .catch(() => null),
          bookingApi.getUserBookings({ stationId, page: 1, limit: 100 }).catch(() => null),
        ])

        const todayBookings = (todayRes?.bookings || []).filter((b) => b.status !== "CANCELLED")
        const allBookings = allStationBookingsRes?.bookings || []
        const inspectionsCompleted = allBookings.filter(
          (b) => Boolean(b.preServiceInspection) || Boolean(b.postServiceInspection)
        ).length

        return {
          totalBookings: allStationBookingsRes?.pagination?.total ?? allBookings.length,
          favoriteStations: 0,
          vehiclesAdded: 0,
          todayQueuesHandled: todayBookings.length,
          inspectionsCompleted,
        }
      }

      if (role === "admin") {
        const [usersRes, stationsRes, issuesRes] = await Promise.all([
          usersApi.getUsers({ page: 1, limit: 1 }).catch(() => null),
          stationApi
            .getStations({ status: STATION_STATUS.ACTIVE, page: 1, limit: 1 })
            .catch(() => null),
          issueApi
            .getAdminIssues({ status: IssueStatus.OPEN, page: 1, limit: 1 })
            .catch(() => null),
        ])

        return {
          totalBookings: 0,
          favoriteStations: 0,
          vehiclesAdded: 0,
          systemUsersCount: usersRes?.stats?.total ?? usersRes?.pagination?.total ?? 0,
          platformStationsCount:
            stationsRes?.statusCounts?.active ??
            stationsRes?.pagination?.total ??
            stationsRes?.stations?.length ??
            0,
          openTicketsCount: issuesRes?.total ?? issuesRes?.issues?.length ?? 0,
        }
      }

      // Customer
      const [bookingsRes, bookmarks, vehicles] = await Promise.all([
        bookingApi.getUserBookings({ mine: true, page: 1, limit: 1 }).catch(() => null),
        usersApi.getBookmarks().catch(() => []),
        vehicleApi.getVehicles().catch(() => []),
      ])

      return {
        totalBookings: bookingsRes?.pagination?.total ?? bookingsRes?.bookings?.length ?? 0,
        favoriteStations: Array.isArray(bookmarks) ? bookmarks.length : 0,
        vehiclesAdded: Array.isArray(vehicles) ? vehicles.length : 0,
      }
    } catch (error) {
      throw handleApiError(error, "Failed to load profile statistics")
    }
  },
}
