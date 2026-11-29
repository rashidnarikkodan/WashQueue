import {
  StationContact,
  StationLocation,
  StationAddress,
  StationImage,
  OperatingHour,
  Holiday,
  SlotConfiguration,
} from "../../domain/entities/Station"
import { PricingEntryInput, ExtraServiceInput } from "./update-station.dto"

export interface CreateStationInput {
  name: string
  description?: string
  contact: StationContact
  location: StationLocation
  address: StationAddress
  images?: StationImage[]
  newFiles?: Express.Multer.File[]
  operatingHours?: OperatingHour[]
  holidays?: Holiday[]
  slotConfig?: SlotConfiguration
  pricing?: PricingEntryInput[]
  amenities?: string[]
  extraServices?: ExtraServiceInput[]
  submitForReview?: boolean
}
