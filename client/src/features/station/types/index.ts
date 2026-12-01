import type { Window as TimeWindowSlot } from "@/features/booking/types/booking.types"
export const StationStatus = {
  DRAFT: "DRAFT",
  PENDING_REVIEW: "PENDING_REVIEW",
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  SUSPENDED: "SUSPENDED",
  REJECTED: "REJECTED",
} as const

export type StationStatus = (typeof StationStatus)[keyof typeof StationStatus]

export const STATION_STATUS = StationStatus

export const MAX_STATIONS_PER_OWNER = 5 as const

export interface OperatingBreak {
  name?: string
  start: string
  end: string
}

export interface OperatingHourDay {
  day: string
  open: string
  close: string
  isClosed: boolean
  breaks?: OperatingBreak[]
}

export interface Station {
  id: string
  ownerId: string
  managerId?: string
  name: string
  description: string
  contact: {
    phone: string
    email: string
  }
  location: {
    latitude: number
    longitude: number
  }
  address: {
    street: string
    city: string
    district?: string
    state: string
    country: string
    pincode: string
  }
  images: {
    url: string
    publicId: string
    isPrimary: boolean
  }[]
  operatingHours: OperatingHourDay[]
  holidays: {
    date: string
    reason?: string
  }[]
  slotConfig: {
    bays: number
    windowDurationMins: number
    capacityPerWindow: number
    walkInReservedSlots: number
    maxAdvanceBookingDays: number
    allowWalkIns: boolean
  }
  amenities: string[]
  rating: number
  reviewCount: number
  verifiedAt?: string
  rejectionReason?: string
  status: StationStatus
  isActive: boolean
  distanceKm?: number
  durationMinutes?: number
  startingPrice?: number
  halfWashPrice?: number
  fullWashPrice?: number
  estimatedWaitMins?: number
  queueDepth?: number
  isOpen?: boolean
  isFavorite?: boolean
  createdAt: string
  updatedAt: string
}

export interface StationPricing {
  id: string
  stationId: string
  vehicleClassId: string
  halfWashPrice: number
  fullWashPrice: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface ExtraService {
  id: string
  stationId: string
  name: string
  slug: string
  description?: string
  pricing: { vehicleClassId: string; price: number }[]
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface StationDetails {
  station: Station
  pricing: StationPricing[]
  extraServices: ExtraService[]
}

export type StationDetail = StationDetails

export const StationSortBy = {
  RECOMMENDED: "RECOMMENDED",
  DISTANCE: "DISTANCE",
  RATING: "RATING",
  PRICE_LOW_TO_HIGH: "PRICE_LOW_TO_HIGH",
  PRICE_HIGH_TO_LOW: "PRICE_HIGH_TO_LOW",
  WAIT_TIME: "WAIT_TIME",
  REVIEW_COUNT: "REVIEW_COUNT",
  NEWEST: "NEWEST",
  nearest: "DISTANCE",
  rating: "RATING",
  fastest: "WAIT_TIME",
  popular: "REVIEW_COUNT",
} as const

export type StationSortBy =
  keyof typeof StationSortBy | (typeof StationSortBy)[keyof typeof StationSortBy]

export const STATION_SORT_BY = StationSortBy

export type WashType = "HALF" | "FULL" | "ALL"

export interface GetStationsQuery {
  latitude?: number
  longitude?: number
  radiusKm?: number
  maxDistanceKm?: number

  search?: string
  status?: string
  ownerId?: string

  vehicleCategory?: string
  vehicleClassId?: string

  washType?: WashType
  minPrice?: number
  maxPrice?: number

  minRating?: number
  minimumRating?: number

  amenities?: string[]
  extraServices?: string[]
  openNow?: boolean
  availableToday?: boolean
  verifiedOnly?: boolean

  sortBy?: StationSortBy | string
  sortOrder?: "asc" | "desc"

  page?: number
  limit?: number
}

export interface StationStatusCounts {
  all: number
  draft: number
  pending: number
  active: number
  inactive: number
  suspended: number
  rejected: number
}

export interface GetStationsResponse {
  stations: Station[]
  pagination: {
    total: number
    page: number
    limit: number
    totalPages: number
    hasNextPage: boolean
    hasPrevPage: boolean
  }
  statusCounts?: StationStatusCounts
}

export interface FilterMetadata {
  vehicleCategories: Array<{ id: string; slug: string; name: string }>
  vehicleClasses: Array<{ id: string; categoryId: string; slug: string; name: string }>
  amenities: Array<{ slug: string; name: string; icon: string }>
  priceBounds: { minPrice: number; maxPrice: number; currency: string }
  sortOptions: Array<{ value: string; label: string }>
}

export interface CreateStationResponse {
  stationId: string
  station: Station
}

export interface StationImage {
  url: string
  publicId: string
  isPrimary: boolean
}

export interface CreateStationInput {
  name: string
  description?: string
  contact: {
    phone: string
    email: string
  }
  location: {
    latitude: number
    longitude: number
  }
  address: {
    street: string
    city: string
    district?: string
    state: string
    country: string
    pincode: string
  }
  images: StationImage[]
  operatingHours?: OperatingHourDay[]
  holidays?: { date: string; reason?: string }[]
  slotConfig?: {
    bays: number
    windowDurationMins: number
    capacityPerWindow: number
    walkInReservedSlots: number
    maxAdvanceBookingDays: number
    allowWalkIns: boolean
  }
  pricing?: PricingEntryInput[]
  amenities?: string[]
  extraServices?: ExtraServiceInput[]
  submitForReview?: boolean
}

export interface UpdateBasicInfoInput {
  name?: string
  description?: string
  contact?: {
    phone: string
    email: string
  }
  location?: {
    latitude: number
    longitude: number
  }
  address?: {
    street: string
    city: string
    district?: string
    state: string
    country: string
    pincode: string
  }
  images?: StationImage[]
  deletedImagePublicIds?: string[]
  status?: StationStatus
}

export interface UpdateAvailabilityInput {
  operatingHours: OperatingHourDay[]
  holidays: { date: string; reason?: string }[]
  slotConfig: {
    bays: number
    windowDurationMins: number
    capacityPerWindow: number
    walkInReservedSlots: number
    maxAdvanceBookingDays: number
    allowWalkIns: boolean
  }
}

export interface PricingEntryInput {
  vehicleClassId: string
  halfWashPrice: number
  fullWashPrice: number
  isActive?: boolean
}

export interface UpdatePricingInput {
  pricing: PricingEntryInput[]
}

export interface ExtraServiceInput {
  id?: string
  name: string
  slug?: string
  description?: string
  pricing: { vehicleClassId: string; price: number }[]
  isActive: boolean
  isDeleted?: boolean
}

export interface UpdateAmenitiesInput {
  amenities: string[]
  extraServices?: ExtraServiceInput[]
}

export interface UpdateStationInput
  extends
    UpdateBasicInfoInput,
    Partial<UpdateAvailabilityInput>,
    Partial<UpdatePricingInput>,
    Partial<UpdateAmenitiesInput> {
  submitForReview?: boolean
}

export interface FilterOptions {
  sortBy: StationSortBy | string
  vehicleCategory: string
  vehicleClassId?: string
  selectedVehicleId?: string
  washType?: WashType
  maxDistanceKm: number
  minRating: number
  minPrice?: number
  maxPrice?: number
  amenities?: string[]
  openNow?: boolean
  verifiedOnly?: boolean
  latitude?: number
  longitude?: number
  search?: string
}

export const DEFAULT_FILTERS: FilterOptions = {
  sortBy: "RECOMMENDED",
  vehicleCategory: "all",
  vehicleClassId: undefined,
  selectedVehicleId: undefined,
  washType: "ALL",
  maxDistanceKm: 25,
  minRating: 0,
  openNow: false,
  verifiedOnly: false,
  amenities: [],
}

export interface StationQueueItem {
  bookingId: string
  bookingNumber: string
  stationId: string
  status: string
  serviceType: string
  isWalkIn: boolean
  customerName: string
  customerPhone: string
  registrationNumber: string
  vehicleModel?: string
  windowStart?: string
  windowEnd?: string
  checkedInAt?: string
  serviceStartedAt?: string
  queuePosition: number
  isBayActive: boolean
  assignedBayNumber?: number
  estimatedWaitMinutes: number
}

export interface StationQueueResponse {
  stationId: string
  stationName: string
  totalBays: number
  activeServicesCount: number
  availableBays: number
  queueDepth: number
  totalActiveAndWaiting: number
  averageWashDurationMinutes: number
  waitingQueue: StationQueueItem[]
  activeServices: StationQueueItem[]
}

export interface BookingCalendarResponse {
  minDate: string
  maxDate: string
  dates: { date: string; status: "AVAILABLE" | "FULL" | "HOLIDAY" | "CLOSED" }[]
}

export interface BookingTimeWindowsResponse {
  stationId: string
  date: string
  windows: TimeWindowSlot[] // Will replace any with TimeWindowSlot if imported, but in api we can use TimeWindowSlot
}

export interface PublicQueueItem {
  id: string
  bookingNumber: string
  position?: number
  bayNumber?: number
  vehicle: string
  package: string
  serviceType: string
  status: string
  serviceStartedAt?: string
  estimatedWaitMinutes?: number
  estimatedServiceStart?: string
  isBayActive: boolean
}

export interface PublicQueueData {
  stationId: string
  stationName: string
  totalBays: number
  activeServicesCount: number
  availableBays: number
  queueDepth: number
  totalActiveAndWaiting: number
  averageWashDurationMinutes: number
  activeServices: PublicQueueItem[]
  waitingQueue: PublicQueueItem[]
}
