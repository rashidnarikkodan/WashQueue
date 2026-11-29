import { IResolveStalledBookingUseCase } from "../interfaces/queue-usecases.interface"
import { AppError } from "@/shared/domain/errors/app-error"
import { HTTP_STATUS } from "@/shared/constants/http.constants"
import { BookingStatus } from "@/modules/booking/domain/entities/Booking"
import { IBookingRepository } from "@/modules/booking/domain/repositories/booking.repository"
import { IBookingStatusLogRepository } from "@/modules/booking/domain/repositories/booking-status-log.repository"
import { BookingStatusLog } from "@/modules/booking/domain/entities/BookingStatusLog"
import { IBookingQueueService } from "../interfaces/booking-queue.interface"
import { IBookingNotificationService } from "@/modules/notification/notification.module"
import { BookingDTOMapper } from "@/modules/booking/application/mappers/booking-dto.mapper"
import { BookingResponseDTO } from "@/modules/booking/application/dtos/booking-response.dto"
import type { IEvaluateAndProcessRefundUseCase } from "@/modules/payment/application/interfaces/payment-usecases.interface"
import logger from "@/shared/config/logger.config"

import { ResolveStalledBookingInput } from "../dtos/queue-operations.dto"

export type { ResolveStalledBookingInput }

export class ResolveStalledBookingUseCase implements IResolveStalledBookingUseCase {
  constructor(
    private readonly bookingRepository: IBookingRepository,
    private readonly bookingStatusLogRepository: IBookingStatusLogRepository,
    private readonly redisQueueService: IBookingQueueService,
    private readonly notificationService: IBookingNotificationService,
    private readonly evaluateAndProcessRefundUseCase?: IEvaluateAndProcessRefundUseCase
  ) {}

  async execute(
    managerUserId: string,
    input: ResolveStalledBookingInput
  ): Promise<BookingResponseDTO> {
    const { bookingId, resolution, targetStatus } = input

    if (!bookingId || !resolution?.trim()) {
      throw new AppError("Booking ID and resolution details are required", HTTP_STATUS.BAD_REQUEST)
    }

    const booking = await this.bookingRepository.findById(bookingId)
    if (!booking) {
      throw new AppError("Booking not found", HTTP_STATUS.NOT_FOUND)
    }

    if (booking.status !== BookingStatus.STALLED) {
      throw new AppError(
        `Only STALLED bookings can be resolved. Current status is ${booking.status}`,
        HTTP_STATUS.BAD_REQUEST
      )
    }

    const previousStatus = booking.stalledInfo?.previousStatus || BookingStatus.CHECKED_IN
    const finalTargetStatus: BookingStatus = targetStatus
      ? (targetStatus as BookingStatus)
      : (previousStatus as BookingStatus)

    const allowedTargets = [
      BookingStatus.CHECKED_IN,
      BookingStatus.IN_SERVICE,
      BookingStatus.CANCELLED,
    ]
    if (!allowedTargets.includes(finalTargetStatus)) {
      throw new AppError(
        `Invalid recovery target status. Allowed target recovery statuses are CHECKED_IN, IN_SERVICE, or CANCELLED`,
        HTTP_STATUS.BAD_REQUEST
      )
    }

    booking.resolveStall(resolution.trim(), managerUserId, finalTargetStatus)

    const domainBooking = await this.bookingRepository.updateWithStatusGuard(
      booking,
      BookingStatus.STALLED
    )

    if (!domainBooking) {
      throw new AppError("Failed to resolve stalled booking", HTTP_STATUS.CONFLICT)
    }

    const now = domainBooking.stalledInfo?.resolvedAt || new Date()

    if (finalTargetStatus === BookingStatus.CANCELLED && this.evaluateAndProcessRefundUseCase) {
      try {
        await this.evaluateAndProcessRefundUseCase.execute({
          bookingId: domainBooking.id,
          responsibility: "STATION",
          reason: `Cancelled from stalled state: ${resolution}`,
        })
      } catch (err) {
        logger.error(
          { error: err, bookingId: domainBooking.id },
          "[ResolveStalledBooking] Booking cancelled from stalled state but refund processing failed; recorded as FAILED"
        )
      }
    }

    const statusLog = new BookingStatusLog({
      id: "",
      bookingId: domainBooking.id,
      fromStatus: BookingStatus.STALLED,
      toStatus: finalTargetStatus,
      changedBy: managerUserId,
      reason: `Stalled booking resolved to ${finalTargetStatus}: ${resolution}`,
      createdAt: now,
    })
    await this.bookingStatusLogRepository.save(statusLog)

    await this.redisQueueService.updateQueueStatus(domainBooking)

    await this.notificationService.notify("QUEUE_UPDATED", domainBooking, {
      resolvedStatus: finalTargetStatus,
      resolution,
    })

    return BookingDTOMapper.toDTO(domainBooking)
  }
}
