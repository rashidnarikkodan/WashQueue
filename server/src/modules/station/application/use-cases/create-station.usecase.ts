import { AppError } from "@/shared/domain/errors/app-error"
import { ValidationError } from "@/shared/domain/errors/validation-error"
import { HTTP_STATUS } from "@/shared/constants/http.constants"
import { Station, StationImage, StationStatus } from "../../domain/entities/Station"
import { IStationRepository } from "../../domain/repositories/station.repository"
import { IStationPricingRepository } from "../../domain/repositories/station-pricing.repository"
import { IExtraServiceRepository } from "../../domain/repositories/extra-service.repository"
import { ISlotConfigRepository } from "../../domain/repositories/slot-config.repository"
import { CreateStationInput } from "../dtos/create-station.dto"
import {
  ICreateStationUseCase,
  IGenerateTimeWindowsUseCase,
} from "../interfaces/station-usecases.interface"
import { IOwnerRepository } from "@/modules/owner/domain/repositories/owner.repository"
import { ForbiddenError } from "@/shared/domain/errors/forbidden-error"
import { ERROR_MESSAGES } from "@/shared/constants/error.constants"
import { MediaUploadService } from "@/shared/application/services/media-upload.service"
import { MAX_STATIONS_PER_OWNER } from "../../domain/constants/station.constants"
import { ITransactionRunner } from "@/shared/domain/transaction.interface"
import { INotificationDispatcherService } from "@/modules/notification/notification.module"
import {
  dispatchStationSubmissionNotifications,
  syncStationExtraServices,
  upsertStationPricing,
  upsertStationSlotConfig,
} from "../services/station-subresources.helper"

export class CreateStationUseCase implements ICreateStationUseCase {
  constructor(
    private readonly stationRepository: IStationRepository,
    private readonly ownerRepository: IOwnerRepository,
    private readonly mediaUploadService?: MediaUploadService,
    private readonly stationPricingRepository?: IStationPricingRepository,
    private readonly extraServiceRepository?: IExtraServiceRepository,
    private readonly slotConfigRepository?: ISlotConfigRepository,
    private readonly generateTimeWindowsUseCase?: IGenerateTimeWindowsUseCase,
    private readonly notificationDispatcher?: INotificationDispatcherService,
    private readonly transactionRunner?: ITransactionRunner
  ) {}

  async execute(userId: string, input: CreateStationInput): Promise<Station> {
    const existingStation = await this.stationRepository.findByName(input.name)
    if (existingStation) {
      throw new AppError("Station with this name already exists", HTTP_STATUS.CONFLICT)
    }

    const owner = await this.ownerRepository.findByUserId(userId)

    if (!owner?.id) {
      throw new ForbiddenError(ERROR_MESSAGES.OWNER_NOT_FOUND)
    }

    if (!owner.isVerified) {
      throw new ForbiddenError(
        "Your owner account is pending approval by an administrator before you can create or manage wash stations."
      )
    }

    const ownerStationCount = await this.stationRepository.countByOwnerId(owner.id)
    if (ownerStationCount >= MAX_STATIONS_PER_OWNER) {
      throw new ForbiddenError(
        `You have reached the maximum limit of ${MAX_STATIONS_PER_OWNER} stations per owner.`
      )
    }

    const shouldSubmitForReview = input.submitForReview !== false

    if (shouldSubmitForReview) {
      const errors: { field: string; message: string }[] = []
      if (!input.operatingHours || input.operatingHours.length === 0) {
        errors.push({
          field: "operatingHours",
          message: "Operating hours must be specified for at least one day",
        })
      } else if (!input.operatingHours.some((h) => !h.isClosed)) {
        errors.push({
          field: "operatingHours",
          message: "Station must be open on at least one day of the week",
        })
      }

      if (!input.slotConfig) {
        errors.push({ field: "slotConfig", message: "Slot configuration is required" })
      } else {
        if (input.slotConfig.windowDurationMins <= 0) {
          errors.push({
            field: "slotConfig.windowDurationMins",
            message: "Window duration must be a positive number of minutes",
          })
        }
        if (input.slotConfig.capacityPerWindow <= 0) {
          errors.push({
            field: "slotConfig.capacityPerWindow",
            message: "Capacity per window must be at least 1",
          })
        }
        if (input.slotConfig.maxAdvanceBookingDays <= 0) {
          errors.push({
            field: "slotConfig.maxAdvanceBookingDays",
            message: "Max advance booking days must be at least 1",
          })
        }
      }

      if (!input.pricing || input.pricing.length === 0) {
        errors.push({
          field: "pricing",
          message: "At least one pricing record must exist for the station",
        })
      }

      if (errors.length > 0) {
        throw new ValidationError("Station is incomplete for submission", errors)
      }
    }

    let images: StationImage[] = input.images ? [...input.images] : []

    if (input.newFiles && input.newFiles.length > 0 && this.mediaUploadService) {
      const uploadedImages = await this.mediaUploadService.uploadMultipleFiles(
        input.newFiles,
        "washqueue/stations"
      )
      const newStationImages: StationImage[] = uploadedImages.map((img, idx) => ({
        url: img.url,
        publicId: img.publicId,
        isPrimary: images.length === 0 && idx === 0,
      }))
      images = [...images, ...newStationImages]
    }

    if (images.length === 0) {
      throw new AppError("At least one image is required", HTTP_STATUS.BAD_REQUEST)
    }

    const station = new Station({
      id: "",
      ownerId: owner.id,
      name: input.name,
      description: input.description ?? "",
      contact: {
        phone: input.contact.phone,
        email: input.contact.email,
      },
      location: {
        latitude: input.location.latitude,
        longitude: input.location.longitude,
      },
      address: {
        street: input.address.street,
        city: input.address.city,
        district: input.address.district ?? "",
        state: input.address.state,
        country: input.address.country,
        pincode: input.address.pincode,
      },
      images: images.map((img) => ({
        url: img.url,
        publicId: img.publicId,
        isPrimary: img.isPrimary ?? false,
      })),
      operatingHours: input.operatingHours ?? [],
      holidays: input.holidays ?? [],
      slotConfig: input.slotConfig ?? {
        bays: 0,
        windowDurationMins: 0,
        capacityPerWindow: 0,
        walkInReservedSlots: 0,
        maxAdvanceBookingDays: 0,
        allowWalkIns: false,
      },
      amenities: input.amenities ?? [],
      rating: 0,
      reviewCount: 0,
      status: shouldSubmitForReview ? StationStatus.PENDING_REVIEW : StationStatus.DRAFT,
      isActive: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    })

    let savedStation: Station | null = null

    const runCreateWork = async (session?: unknown) => {
      savedStation = await this.stationRepository.save(station)

      if (input.slotConfig && this.slotConfigRepository) {
        await upsertStationSlotConfig(this.slotConfigRepository, savedStation.id, input.slotConfig)
      }

      if (input.pricing && input.pricing.length > 0 && this.stationPricingRepository) {
        await upsertStationPricing(
          this.stationPricingRepository,
          savedStation.id,
          input.pricing,
          session
        )
      }

      if (input.extraServices && input.extraServices.length > 0 && this.extraServiceRepository) {
        await syncStationExtraServices(
          this.extraServiceRepository,
          savedStation.id,
          input.extraServices,
          session
        )
      }

      if (input.operatingHours?.length && input.slotConfig && this.generateTimeWindowsUseCase) {
        await this.generateTimeWindowsUseCase.execute(savedStation.id, true)
      }
    }

    if (this.transactionRunner) {
      await this.transactionRunner.runInTransaction(runCreateWork)
    } else {
      await runCreateWork()
    }

    if (!savedStation) {
      throw new AppError("Failed to create station", HTTP_STATUS.INTERNAL_SERVER_ERROR)
    }

    const created: Station = savedStation

    if (created.status === StationStatus.PENDING_REVIEW) {
      await dispatchStationSubmissionNotifications(this.notificationDispatcher, {
        userId,
        ownerId: owner.id,
        stationId: created.id,
        stationName: created.name,
      })
    }

    return created
  }
}
