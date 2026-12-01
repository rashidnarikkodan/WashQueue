import { api } from "@/shared/config/axios"
import { API_ROUTES } from "@/shared/constants/api.const"
import { handleApiError } from "@/shared/utils/handleApiError"
import { cachedRequest, invalidateCache, setCacheValue } from "@/shared/utils/requestCache"
import type {
  CreateStationInput,
  CreateStationResponse,
  FilterMetadata,
  GetStationsQuery,
  GetStationsResponse,
  Station,
  StationDetail,
  UpdateStationInput,
  BookingCalendarResponse,
  BookingTimeWindowsResponse,
  PublicQueueData,
} from "@/features/station/types"

import type { ApiResponse } from "../types/ApiResponse"

export const stationApi = {
  getFilterOptions: async (): Promise<FilterMetadata> => {
    try {
      return await cachedRequest(
        "stations:filter-options",
        async () => {
          const response = await api.get(`${API_ROUTES.STATIONS.ROOT}/filter-options`)
          return response.data.data
        },
        5 * 60 * 1000
      )
    } catch (error) {
      throw handleApiError(error, "Failed to retrieve filter options")
    }
  },

  getStations: async (query: GetStationsQuery = {}): Promise<GetStationsResponse> => {
    try {
      const normalizedKey = Object.keys(query)
        .sort()
        .reduce<Record<string, unknown>>((acc, key) => {
          const val = query[key as keyof GetStationsQuery]
          if (val !== undefined && val !== "") acc[key] = val
          return acc
        }, {})
      const cacheKey = `stations:list:${JSON.stringify(normalizedKey)}`

      return await cachedRequest(
        cacheKey,
        async () => {
          const response = await api.get(API_ROUTES.STATIONS.ROOT, {
            params: query,
          })

          const raw = response.data.data
          if (Array.isArray(raw)) {
            return {
              stations: raw,
              pagination: {
                total: raw.length,
                page: query.page ?? 1,
                limit: query.limit ?? 10,
                totalPages: 1,
                hasNextPage: false,
                hasPrevPage: false,
              },
            }
          }

          return {
            stations: raw?.stations || [],
            pagination: raw?.pagination || {
              total: 0,
              page: query.page ?? 1,
              limit: query.limit ?? 10,
              totalPages: 1,
              hasNextPage: false,
              hasPrevPage: false,
            },
            statusCounts: raw?.statusCounts,
          }
        },
        20_000
      )
    } catch (error) {
      throw handleApiError(error, "Failed to retrieve stations")
    }
  },

  getStationById: async (
    id: string,
    origin?: { latitude: number; longitude: number }
  ): Promise<StationDetail> => {
    try {
      const cacheKey = origin
        ? `stations:detail:${id}:${origin.latitude.toFixed(3)}:${origin.longitude.toFixed(3)}`
        : `stations:detail:${id}`

      return await cachedRequest(
        cacheKey,
        async () => {
          const response = await api.get<{ data: StationDetail }>(API_ROUTES.STATIONS.BY_ID(id), {
            params: origin ? { latitude: origin.latitude, longitude: origin.longitude } : undefined,
          })
          return response.data.data
        },
        30_000
      )
    } catch (error) {
      throw handleApiError(error, "Failed to retrieve station details")
    }
  },

  createStation: async (input: CreateStationInput | FormData): Promise<CreateStationResponse> => {
    try {
      const isFormData = typeof FormData !== "undefined" && input instanceof FormData
      const response = await api.post<ApiResponse<CreateStationResponse>>(
        API_ROUTES.STATIONS.ROOT,
        input,
        isFormData ? { headers: { "Content-Type": "multipart/form-data" } } : undefined
      )
      invalidateCache("stations:list:")
      return response.data.data
    } catch (error) {
      throw handleApiError(error, "Failed to create station")
    }
  },

  updateStation: async (
    id: string,
    input: UpdateStationInput | FormData
  ): Promise<StationDetail> => {
    try {
      const isFormData = typeof FormData !== "undefined" && input instanceof FormData
      const response = await api.patch<{ data: StationDetail }>(
        API_ROUTES.STATIONS.BY_ID(id),
        input,
        isFormData ? { headers: { "Content-Type": "multipart/form-data" } } : undefined
      )
      const detail = response.data.data
      invalidateCache("stations:list:")
      setCacheValue(`stations:detail:${id}`, detail)
      return detail
    } catch (error) {
      throw handleApiError(error, "Failed to update station")
    }
  },

  submitStation: async (id: string): Promise<Station> => {
    try {
      const response = await api.post<{ data: Station }>(API_ROUTES.STATIONS.SUBMIT(id))
      invalidateCache("stations:list:")
      invalidateCache(`stations:detail:${id}`)
      return response.data.data
    } catch (error) {
      throw handleApiError(error, "Failed to submit station for review")
    }
  },

  reviewStation: async (
    id: string,
    action: "APPROVE" | "REJECT" | "SUSPEND",
    rejectionReason?: string
  ): Promise<Station> => {
    try {
      const response = await api.patch<{ data: Station }>(API_ROUTES.STATIONS.REVIEW(id), {
        action,
        rejectionReason,
      })
      invalidateCache("stations:list:")
      invalidateCache(`stations:detail:${id}`)
      return response.data.data
    } catch (error) {
      throw handleApiError(error, `Failed to ${action.toLowerCase()} station`)
    }
  },

  deleteStation: async (id: string): Promise<void> => {
    try {
      await api.delete(API_ROUTES.STATIONS.BY_ID(id))
      invalidateCache("stations:list:")
      invalidateCache(`stations:detail:${id}`)
    } catch (error) {
      throw handleApiError(error, "Failed to delete station draft")
    }
  },

  toggleActiveStation: async (id: string): Promise<Station> => {
    try {
      const response = await api.patch<{ data: Station }>(
        `${API_ROUTES.STATIONS.BY_ID(id)}/toggle-active`
      )
      invalidateCache("stations:list:")
      invalidateCache(`stations:detail:${id}`)
      return response.data.data
    } catch (error) {
      throw handleApiError(error, "Failed to toggle station activation status")
    }
  },

  getBookingCalendar: async (stationId: string): Promise<BookingCalendarResponse> => {
    try {
      const response = await api.get(`/stations/${stationId}/booking-calendar`)
      return response.data.data
    } catch (error) {
      throw handleApiError(error, "Failed to retrieve booking calendar")
    }
  },

  getAvailableTimeWindows: async (
    stationId: string,
    date: string
  ): Promise<BookingTimeWindowsResponse> => {
    try {
      const response = await api.get(`/stations/${stationId}/time-windows`, {
        params: { date },
      })
      return response.data.data
    } catch (error) {
      throw handleApiError(error, "Failed to retrieve time windows")
    }
  },

  getPublicLiveQueue: async (stationId: string): Promise<PublicQueueData> => {
    try {
      const response = await api.get(`/bookings/stations/${stationId}/public-queue`)
      return response.data.data
    } catch (error) {
      throw handleApiError(error, "Failed to retrieve station live queue")
    }
  },
}
