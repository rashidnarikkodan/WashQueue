import { Request, Response } from "express"
import cloudinary from "@/shared/config/cloudinary.config"
import env from "@/shared/config/env.config"
import { StorageFactory } from "@/shared/infrastructure/storage/storage.factory"
import { AuthenticatedRequest } from "@/shared/infrastructure/http/middleware/authenticate"
import { HTTP_STATUS } from "@/shared/constants/http.constants"
import { ERROR_MESSAGES } from "@/shared/constants/error.constants"
import { UnauthorizedError } from "@/shared/domain/errors/unauthorized-error"
import { AppError } from "@/shared/domain/errors/app-error"
import success from "@/shared/utils/success"
import {
  ICompleteHandoverUseCase,
  IGetOperationalQueueUseCase,
  IGetPublicStationQueueUseCase,
  IResolveStalledBookingUseCase,
  ISavePostInspectionUseCase,
  ISavePreInspectionAndCheckInUseCase,
  IStartServiceUseCase,
  IStallBookingUseCase,
  IValidateQRForCheckInUseCase,
  IAdvanceBookingStatusUseCase,
} from "../../application/interfaces/queue-usecases.interface"
import { QueueDTOMapper } from "../../application/mappers/queue-dto.mapper"

export class QueueController {
  constructor(
    private readonly validateQrUseCase: IValidateQRForCheckInUseCase,
    private readonly savePreInspectionUseCase: ISavePreInspectionAndCheckInUseCase,
    private readonly getOperationalQueueUseCase: IGetOperationalQueueUseCase,
    private readonly startServiceUseCase: IStartServiceUseCase,
    private readonly savePostInspectionUseCase: ISavePostInspectionUseCase,
    private readonly completeHandoverUseCase: ICompleteHandoverUseCase,
    private readonly stallBookingUseCase: IStallBookingUseCase,
    private readonly resolveStalledBookingUseCase: IResolveStalledBookingUseCase,
    private readonly getPublicStationQueueUseCase: IGetPublicStationQueueUseCase,
    private readonly advanceBookingStatusUseCase?: IAdvanceBookingStatusUseCase
  ) {}

  getPublicStationQueue = async (req: Request, res: Response): Promise<void> => {
    const { stationId } = req.params as { stationId: string }
    const publicQueueData = await this.getPublicStationQueueUseCase.execute(stationId)
    success(
      res,
      QueueDTOMapper.toPublicQueueDTO(publicQueueData),
      HTTP_STATUS.OK,
      "Public station live queue retrieved successfully"
    )
  }

  getOperationalQueue = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const managerUserId = req.user?.userId
    if (!managerUserId) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const { stationId } = req.params as { stationId: string }
    const queueData = await this.getOperationalQueueUseCase.execute(managerUserId, stationId)
    success(
      res,
      QueueDTOMapper.toOperationalStationQueueDTO(queueData),
      HTTP_STATUS.OK,
      "Operational queue retrieved successfully"
    )
  }

  validateQr = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const managerUserId = req.user?.userId
    if (!managerUserId) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const booking = await this.validateQrUseCase.execute(managerUserId, req.body)
    success(res, booking, HTTP_STATUS.OK, "QR Code validated successfully")
  }

  getInspectionUploadSignature = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    const managerUserId = req.user?.userId
    if (!managerUserId) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    if (StorageFactory.getActiveProvider() === "s3") {
      const { filename, contentType, folder } = req.query as {
        filename?: string
        contentType?: string
        folder?: string
      }
      const s3Storage = StorageFactory.getS3Service()
      const presigned = await s3Storage.generatePresignedUploadUrl({
        filename,
        contentType,
        folder: folder || "washqueue/inspections",
      })

      success(
        res,
        {
          provider: "s3",
          uploadUrl: presigned.uploadUrl,
          fileUrl: presigned.fileUrl,
          key: presigned.key,
          folder: folder || "washqueue/inspections",
        },
        HTTP_STATUS.OK,
        "S3 presigned upload URL generated"
      )
      return
    }

    const timestamp = Math.round(Date.now() / 1000)
    const folder = "washqueue/inspections"
    const signature = cloudinary.utils.api_sign_request(
      { timestamp, folder },
      env.CLOUDINARY_API_SECRET
    )

    success(
      res,
      {
        provider: "cloudinary",
        signature,
        timestamp,
        folder,
        apiKey: env.CLOUDINARY_API_KEY,
        cloudName: env.CLOUDINARY_CLOUD_NAME,
      },
      HTTP_STATUS.OK,
      "Cloudinary upload signature generated"
    )
  }

  submitPreInspection = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const managerUserId = req.user?.userId
    if (!managerUserId) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const { bookingId } = req.params as { bookingId: string }
    const booking = await this.savePreInspectionUseCase.execute(managerUserId, {
      bookingId,
      ...req.body,
    })
    success(res, booking, HTTP_STATUS.OK, "Pre-service inspection completed and vehicle checked in")
  }

  startService = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const managerUserId = req.user?.userId
    if (!managerUserId) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const { bookingId } = req.params as { bookingId: string }
    const booking = await this.startServiceUseCase.execute(managerUserId, bookingId)
    success(res, booking, HTTP_STATUS.OK, "Wash service started successfully")
  }

  submitPostInspection = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const managerUserId = req.user?.userId
    if (!managerUserId) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const { bookingId } = req.params as { bookingId: string }
    const booking = await this.savePostInspectionUseCase.execute(managerUserId, {
      bookingId,
      ...req.body,
    })
    success(res, booking, HTTP_STATUS.OK, "Post-service inspection completed successfully")
  }

  completeHandover = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const managerUserId = req.user?.userId
    if (!managerUserId) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const { bookingId } = req.params as { bookingId: string }
    const booking = await this.completeHandoverUseCase.execute(
      managerUserId,
      bookingId,
      req.body?.notes
    )

    let message = "Vehicle handover completed & booking closed successfully"
    const settlementOutcome = booking.settlementOutcome
    if (settlementOutcome) {
      switch (settlementOutcome.status) {
        case "PROCESSED":
          message = "Handover completed & payout transferred to owner successfully"
          break
        case "HELD":
          message =
            "Handover completed. Payout is on hold: " +
            (settlementOutcome.holdReason || "owner payout account not linked")
          break
        case "FAILED":
          message =
            "Handover completed, but the payout transfer failed: " +
            (settlementOutcome.failureReason || "unknown error")
          break
        case "PROCESSING":
        case "PENDING":
          message = "Handover completed. Payout will be processed shortly"
          break
      }
    }

    success(res, booking, HTTP_STATUS.OK, message)
  }

  stallBooking = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const managerUserId = req.user?.userId
    if (!managerUserId) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const { bookingId } = req.params as { bookingId: string }
    const booking = await this.stallBookingUseCase.execute(managerUserId, {
      bookingId,
      reason: req.body.reason,
    })
    success(res, booking, HTTP_STATUS.OK, "Booking transitioned to STALLED state successfully")
  }

  resolveStalled = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const managerUserId = req.user?.userId
    if (!managerUserId) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const { bookingId } = req.params as { bookingId: string }
    const booking = await this.resolveStalledBookingUseCase.execute(managerUserId, {
      bookingId,
      resolution: req.body.resolution,
      targetStatus: req.body.targetStatus,
    })
    success(res, booking, HTTP_STATUS.OK, "Stalled booking resolved successfully")
  }

  advanceStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const managerUserId = req.user?.userId
    if (!managerUserId) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const { bookingId } = req.params as { bookingId: string }
    const { targetStatus, reason } = req.body as { targetStatus: string; reason?: string }

    if (!this.advanceBookingStatusUseCase) {
      throw new AppError(
        "Status advancement service is unavailable",
        HTTP_STATUS.INTERNAL_SERVER_ERROR
      )
    }

    const booking = await this.advanceBookingStatusUseCase.execute(managerUserId, {
      bookingId,
      targetStatus,
      reason,
    })
    success(res, booking, HTTP_STATUS.OK, `Booking status updated to ${targetStatus}`)
  }
}
