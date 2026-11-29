import { NotFoundError } from "@/shared/domain/errors/not-found-error"
import { ForbiddenError } from "@/shared/domain/errors/forbidden-error"
import { AppError } from "@/shared/domain/errors/app-error"
import { HTTP_STATUS } from "@/shared/constants/http.constants"
import { IStationRepository } from "../../domain/repositories/station.repository"
import { IStationPricingRepository } from "../../domain/repositories/station-pricing.repository"
import { IExtraServiceRepository } from "../../domain/repositories/extra-service.repository"
import { ISlotConfigRepository } from "../../domain/repositories/slot-config.repository"
import { UpdateStationInput } from "../dtos/update-station.dto"
import { StationDetailResponseDto } from "../dtos/get-station.dto"
import { StationDTOMapper } from "../mappers/station-dto.mapper"
import {
  IGenerateTimeWindowsUseCase,
  IUpdateStationUseCase,
} from "../interfaces/station-usecases.interface"
import { IOwnerRepository } from "@/modules/owner/domain/repositories/owner.repository"
import { IManagerAssignmentRepository } from "@/modules/manager/domain/repositories/manager-assignment.repository"
import { ManagerPermission } from "@/modules/manager/domain/entities/ManagerAssignment"
import { IMediaStorage } from "@/shared/application/interfaces/media.interface"
import { MediaUploadService } from "@/shared/application/services/media-upload.service"
import { Station, StationImage, StationStatus } from "../../domain/entities/Station"
import { ITransactionRunner } from "@/shared/domain/transaction.interface"
import { INotificationDispatcherService } from "@/modules/notification/notification.module"
import {
  dispatchStationSubmissionNotifications,
  syncStationExtraServices,
  upsertStationPricing,
  upsertStationSlotConfig,
} from "../services/station-subresources.helper"

export class UpdateStationUseCase implements IUpdateStationUseCase {
  constructor(
    private readonly stationRepository: IStationRepository,
    private readonly ownerRepository: IOwnerRepository,
    private readonly stationPricingRepository: IStationPricingRepository,
    private readonly extraServiceRepository: IExtraServiceRepository,
    private readonly mediaStorage?: IMediaStorage,
    private readonly mediaUploadService?: MediaUploadService,
    private readonly managerAssignmentRepository?: IManagerAssignmentRepository,
    private readonly slotConfigRepository?: ISlotConfigRepository,
    private readonly generateTimeWindowsUseCase?: IGenerateTimeWindowsUseCase,
    private readonly transactionRunner?: ITransactionRunner,
    private readonly notificationDispatcher?: INotificationDispatcherService
  ) {}

  private checkRequiresAdminApproval(station: Station, updates: UpdateStationInput): boolean {
    if (station.status !== StationStatus.ACTIVE) return false
    const props = station.getProps()

    const nameChanged = updates.name !== undefined && updates.name.trim() !== props.name.trim()
    const phoneChanged =
      updates.contact?.phone !== undefined &&
      updates.contact.phone.trim() !== (props.contact?.phone || "").trim()
    const emailChanged =
      updates.contact?.email !== undefined &&
      updates.contact.email.trim() !== (props.contact?.email || "").trim()
    const locationChanged =
      (updates.location?.latitude !== undefined &&
        updates.location.latitude !== props.location?.latitude) ||
      (updates.location?.longitude !== undefined &&
        updates.location.longitude !== props.location?.longitude)

    const addr = updates.address
    const addressChanged =
      (addr?.street !== undefined && addr.street.trim() !== (props.address?.street || "").trim()) ||
      (addr?.city !== undefined && addr.city.trim() !== (props.address?.city || "").trim()) ||
      (addr?.district !== undefined &&
        addr.district.trim() !== (props.address?.district || "").trim()) ||
      (addr?.state !== undefined && addr.state.trim() !== (props.address?.state || "").trim()) ||
      (addr?.country !== undefined &&
        addr.country.trim() !== (props.address?.country || "").trim()) ||
      (addr?.pincode !== undefined && addr.pincode.trim() !== (props.address?.pincode || "").trim())

    const imagesChanged =
      updates.images !== undefined ||
      Boolean(updates.deletedImagePublicIds && updates.deletedImagePublicIds.length > 0) ||
      Boolean(updates.newFiles && updates.newFiles.length > 0)

    const slotConfigChanged =
      (updates.slotConfig?.bays !== undefined &&
        updates.slotConfig.bays !== props.slotConfig?.bays) ||
      (updates.slotConfig?.windowDurationMins !== undefined &&
        updates.slotConfig.windowDurationMins !== props.slotConfig?.windowDurationMins) ||
      (updates.slotConfig?.capacityPerWindow !== undefined &&
        updates.slotConfig.capacityPerWindow !== props.slotConfig?.capacityPerWindow)

    const pricingChanged = Boolean(updates.pricing && updates.pricing.length > 0)
    const extraServicesChanged = Boolean(updates.extraServices && updates.extraServices.length > 0)

    return (
      nameChanged ||
      phoneChanged ||
      emailChanged ||
      locationChanged ||
      addressChanged ||
      imagesChanged ||
      slotConfigChanged ||
      pricingChanged ||
      extraServicesChanged
    )
  }

  async execute(
    stationId: string,
    userId: string,
    updates: UpdateStationInput
  ): Promise<StationDetailResponseDto> {
    const station = await this.stationRepository.findById(stationId)
    if (!station) {
      throw new NotFoundError("Station not found")
    }

    const owner = await this.ownerRepository.findByUserId(userId)
    let isAuthorized = false

    if (owner && station.ownerId === owner.id) {
      if (!owner.isVerified) {
        throw new ForbiddenError(
          "Your owner account is pending approval by an administrator before you can modify stations."
        )
      }
      isAuthorized = true
    } else if (this.managerAssignmentRepository) {
      const assignment = await this.managerAssignmentRepository.findByUserAndStation(
        userId,
        stationId
      )
      if (
        assignment &&
        assignment.isActive &&
        assignment.hasPermission(ManagerPermission.STATION_SETTINGS)
      ) {
        isAuthorized = true
      }
    }

    if (!isAuthorized) {
      throw new ForbiddenError("You are not authorized to update this station")
    }

    const runUpdateWork = async (session?: unknown) => {
      if (this.checkRequiresAdminApproval(station, updates)) {
        station.updateStatus(StationStatus.PENDING_REVIEW)
      }

      const hasBasicUpdates =
        updates.name !== undefined ||
        updates.description !== undefined ||
        updates.contact !== undefined ||
        updates.location !== undefined ||
        updates.address !== undefined ||
        updates.images !== undefined ||
        Boolean(updates.newFiles && updates.newFiles.length > 0) ||
        Boolean(updates.deletedImagePublicIds && updates.deletedImagePublicIds.length > 0) ||
        updates.status !== undefined

      if (hasBasicUpdates) {
        if (
          updates.deletedImagePublicIds &&
          updates.deletedImagePublicIds.length > 0 &&
          this.mediaStorage
        ) {
          for (const pubId of updates.deletedImagePublicIds) {
            try {
              await this.mediaStorage.delete(pubId)
            } catch (err) {
              console.warn(`Failed to delete media asset ${pubId}:`, err)
            }
          }
        }

        const props = station.getProps()
        let currentImages: StationImage[] = updates.images ?? props.images
        if (updates.newFiles && updates.newFiles.length > 0 && this.mediaUploadService) {
          const uploaded = await this.mediaUploadService.uploadMultipleFiles(
            updates.newFiles,
            "washqueue/stations"
          )
          const newStationImages: StationImage[] = uploaded.map((img, idx) => ({
            url: img.url,
            publicId: img.publicId,
            isPrimary: currentImages.length === 0 && idx === 0,
          }))
          currentImages = [...currentImages, ...newStationImages]
        }

        if (
          updates.name ||
          updates.description !== undefined ||
          updates.contact ||
          updates.location ||
          updates.address ||
          updates.images ||
          updates.newFiles
        ) {
          station.updateBasicInformation({
            name: updates.name ?? props.name,
            description: updates.description ?? props.description,
            contact: updates.contact ?? props.contact,
            location: updates.location ?? props.location,
            address: updates.address ?? props.address,
            images: currentImages,
          })
        }
        if (updates.status) {
          station.updateStatus(updates.status)
        }
      }

      const hasAvailabilityUpdates =
        updates.operatingHours !== undefined ||
        updates.holidays !== undefined ||
        updates.slotConfig !== undefined

      if (hasAvailabilityUpdates) {
        const props = station.getProps()
        station.updateAvailability({
          operatingHours: updates.operatingHours ?? props.operatingHours,
          holidays: updates.holidays ?? props.holidays ?? [],
          slotConfig: updates.slotConfig ?? props.slotConfig,
        })

        if (updates.slotConfig && this.slotConfigRepository) {
          await upsertStationSlotConfig(this.slotConfigRepository, stationId, updates.slotConfig)
        }
      }

      if (updates.amenities !== undefined) {
        station.updateAmenities(updates.amenities)
      }

      if (updates.submitForReview) {
        if (station.status !== StationStatus.DRAFT && station.status !== StationStatus.REJECTED) {
          throw new AppError(
            "Only draft or rejected stations can be submitted for review",
            HTTP_STATUS.BAD_REQUEST
          )
        }
        station.submit()
      }

      if (
        hasBasicUpdates ||
        hasAvailabilityUpdates ||
        updates.amenities !== undefined ||
        updates.submitForReview ||
        station.status === StationStatus.PENDING_REVIEW
      ) {
        await this.stationRepository.save(station)
      }

      if (hasAvailabilityUpdates && this.generateTimeWindowsUseCase) {
        await this.generateTimeWindowsUseCase.execute(stationId, true)
      }

      if (updates.pricing && Array.isArray(updates.pricing)) {
        await upsertStationPricing(
          this.stationPricingRepository,
          stationId,
          updates.pricing,
          session
        )
      }

      if (updates.extraServices && Array.isArray(updates.extraServices)) {
        await syncStationExtraServices(
          this.extraServiceRepository,
          stationId,
          updates.extraServices,
          session
        )
      }
    }

    if (this.transactionRunner) {
      await this.transactionRunner.runInTransaction(runUpdateWork)
    } else {
      await runUpdateWork()
    }

    const updatedStation = await this.stationRepository.findById(stationId)
    if (!updatedStation) {
      throw new NotFoundError("Station not found after update")
    }

    if (updates.submitForReview && owner?.id) {
      await dispatchStationSubmissionNotifications(this.notificationDispatcher, {
        userId,
        ownerId: owner.id,
        stationId: updatedStation.id,
        stationName: updatedStation.name,
      })
    }

    const pricing = await this.stationPricingRepository.findByStationId(stationId)
    const extraServices = await this.extraServiceRepository.findByStationId(stationId)

    return StationDTOMapper.toDetailDTO(updatedStation, pricing, extraServices)
  }
}
