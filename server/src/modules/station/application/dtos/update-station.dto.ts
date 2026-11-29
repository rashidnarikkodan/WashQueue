import {
  OperatingHour,
  Holiday,
  SlotConfiguration,
  StationContact,
  StationLocation,
  StationAddress,
  StationImage,
  StationStatus,
} from "../../domain/entities/Station"

export interface UpdateBasicInfoInput {
  name?: string
  description?: string
  contact?: StationContact
  location?: StationLocation
  address?: StationAddress
  images?: StationImage[]
  newFiles?: Express.Multer.File[]
  deletedImagePublicIds?: string[]
  status?: StationStatus
}

export interface UpdateAvailabilityInput {
  operatingHours: OperatingHour[]
  holidays: Holiday[]
  slotConfig: SlotConfiguration
}

export interface PricingEntryInput {
  vehicleClassId: string
  halfWashPrice: number
  fullWashPrice: number
  isActive?: boolean
}

export interface UpsertPricingInput {
  pricing: PricingEntryInput[]
}

export interface ExtraServicePricingInput {
  vehicleClassId: string
  price: number
}

export interface ExtraServiceInput {
  id?: string
  name: string
  slug?: string
  description?: string
  pricing: ExtraServicePricingInput[]
  isActive: boolean
  isDeleted?: boolean
}

export interface UpdateAmenitiesInput {
  amenities: string[]
  extraServices?: ExtraServiceInput[]
}

export interface UpdateStationInput {
  name?: string
  description?: string
  contact?: StationContact
  location?: StationLocation
  address?: StationAddress
  images?: StationImage[]
  newFiles?: Express.Multer.File[]
  deletedImagePublicIds?: string[]
  status?: StationStatus
  operatingHours?: OperatingHour[]
  holidays?: Holiday[]
  slotConfig?: SlotConfiguration
  pricing?: PricingEntryInput[]
  amenities?: string[]
  extraServices?: ExtraServiceInput[]
  submitForReview?: boolean
}
