import { Request } from "express"
import { AuthenticatedRequest } from "@/shared/infrastructure/http/middleware/authenticate"
import { AppError } from "@/shared/domain/errors/app-error"
import { HTTP_STATUS } from "@/shared/constants/http.constants"
import { CreateStationInput } from "../dtos/create-station.dto"
import { UpdateStationInput } from "../dtos/update-station.dto"
import { safeJsonParse } from "./station-step.parser"
import {
  Holiday,
  OperatingHour,
  SlotConfiguration,
  StationImage,
  StationStatus,
} from "../../domain/entities/Station"

import { ReviewStationRequestInput } from "../interfaces/station-request.interface"

const parseBooleanFlag = (val: unknown): boolean | undefined => {
  if (val === undefined || val === null || val === "") return undefined
  if (typeof val === "boolean") return val
  if (typeof val === "string") {
    if (val === "true" || val === "1") return true
    if (val === "false" || val === "0") return false
  }
  return Boolean(val)
}

export class StationRequestMapper {
  extractStationId(req: Request | AuthenticatedRequest): string {
    const rawStationId = req.params.stationId || req.params.id
    const candidateStationId = Array.isArray(rawStationId) ? rawStationId[0] : rawStationId
    if (
      !candidateStationId ||
      typeof candidateStationId !== "string" ||
      !candidateStationId.trim()
    ) {
      throw new AppError("Station ID is required", HTTP_STATUS.BAD_REQUEST)
    }
    return candidateStationId.trim()
  }

  extractReviewInput(req: AuthenticatedRequest): ReviewStationRequestInput {
    const { action, rejectionReason } = req.body
    if (action !== "APPROVE" && action !== "REJECT" && action !== "SUSPEND") {
      throw new AppError("Action must be APPROVE, REJECT, or SUSPEND", HTTP_STATUS.BAD_REQUEST)
    }
    return {
      action,
      rejectionReason,
    }
  }

  private extractUploadedFiles(req: AuthenticatedRequest): Express.Multer.File[] {
    const files = req.files
    if (Array.isArray(files)) return files
    if (files && typeof files === "object") {
      return Object.values(files).flat()
    }
    return []
  }

  private normalizeHolidays(rawHolidays: unknown): Holiday[] | undefined {
    const parsed = safeJsonParse<Holiday[] | undefined>(rawHolidays, undefined)
    if (!parsed) return undefined
    return parsed.map((h) => ({
      date: h.date ? new Date(h.date) : new Date(),
      reason: h.reason,
    }))
  }

  mapToCreateInput(req: AuthenticatedRequest): CreateStationInput {
    const { name, description } = req.body

    const contact = safeJsonParse(req.body.contact, req.body.contact)
    const location = safeJsonParse(req.body.location, req.body.location)
    const address = safeJsonParse(req.body.address, req.body.address)
    const images: StationImage[] = safeJsonParse(req.body.images, [])
    const operatingHours = safeJsonParse<OperatingHour[] | undefined>(
      req.body.operatingHours,
      undefined
    )
    const holidays = this.normalizeHolidays(req.body.holidays)
    const slotConfig = safeJsonParse<SlotConfiguration | undefined>(req.body.slotConfig, undefined)
    const pricing = safeJsonParse(req.body.pricing, undefined)
    const amenities = safeJsonParse<string[] | undefined>(req.body.amenities, undefined)
    const extraServices = safeJsonParse(req.body.extraServices, undefined)
    const submitForReview = parseBooleanFlag(req.body.submitForReview)
    const multerFiles = this.extractUploadedFiles(req)

    return {
      name,
      description,
      contact,
      location,
      address,
      images: images.length > 0 ? images : undefined,
      newFiles: multerFiles.length > 0 ? multerFiles : undefined,
      operatingHours,
      holidays,
      slotConfig,
      pricing,
      amenities,
      extraServices,
      submitForReview,
    }
  }

  async mapToUpdateInput(req: AuthenticatedRequest): Promise<UpdateStationInput> {
    const multerFiles = this.extractUploadedFiles(req)

    const images =
      req.body.images !== undefined
        ? safeJsonParse<StationImage[] | undefined>(req.body.images, undefined)
        : undefined
    const deletedImagePublicIds =
      req.body.deletedImagePublicIds !== undefined
        ? safeJsonParse<string[] | undefined>(req.body.deletedImagePublicIds, undefined)
        : undefined

    const contact =
      req.body.contact !== undefined ? safeJsonParse(req.body.contact, undefined) : undefined
    const location =
      req.body.location !== undefined ? safeJsonParse(req.body.location, undefined) : undefined
    const address =
      req.body.address !== undefined ? safeJsonParse(req.body.address, undefined) : undefined

    const operatingHours =
      req.body.operatingHours !== undefined
        ? safeJsonParse<OperatingHour[] | undefined>(req.body.operatingHours, undefined)
        : undefined
    const holidays =
      req.body.holidays !== undefined ? this.normalizeHolidays(req.body.holidays) : undefined
    const slotConfig =
      req.body.slotConfig !== undefined
        ? safeJsonParse<SlotConfiguration | undefined>(req.body.slotConfig, undefined)
        : undefined

    const pricing =
      req.body.pricing !== undefined ? safeJsonParse(req.body.pricing, undefined) : undefined
    const amenities =
      req.body.amenities !== undefined
        ? safeJsonParse<string[] | undefined>(req.body.amenities, undefined)
        : undefined
    const extraServices =
      req.body.extraServices !== undefined
        ? safeJsonParse(req.body.extraServices, undefined)
        : undefined

    return {
      name: req.body.name,
      description: req.body.description,
      contact,
      location,
      address,
      images,
      newFiles: multerFiles.length > 0 ? multerFiles : undefined,
      deletedImagePublicIds,
      status: req.body.status as StationStatus | undefined,
      operatingHours,
      holidays,
      slotConfig,
      pricing,
      amenities,
      extraServices,
      submitForReview: parseBooleanFlag(req.body.submitForReview),
    }
  }
}
