import { AppError } from "@/shared/domain/errors/app-error"
import { HTTP_STATUS } from "@/shared/constants/http.constants"
import { BookingStatus, PaymentMethod, PaymentStatus } from "../../domain/entities/Booking"
import { IBookingRepository } from "../../domain/repositories/booking.repository"
import { IBookingStatusLogRepository } from "../../domain/repositories/booking-status-log.repository"
import { BookingStatusLog } from "../../domain/entities/BookingStatusLog"
import { IBookingQueueService } from "@/modules/queue/application/interfaces/booking-queue.interface"
import { IBookingNotificationService } from "@/modules/notification/notification.module"
import { BookingDTOMapper } from "../mappers/booking-dto.mapper"
import { CancelBookingInput } from "../dtos/cancel-booking.dto"
import { BookingResponseDTO } from "../dtos/booking-response.dto"
import { ICancelBookingUseCase } from "../interfaces/booking-usecases.interface"
import type { IEvaluateAndProcessRefundUseCase } from "@/modules/payment/application/interfaces/payment-usecases.interface"
import type { ICreateSettlementUseCase } from "@/modules/settlement/application/interfaces/settlement-usecases.interface"
import { calculatePlatformCommission } from "../../domain/services/CommissionCalculationService"
import { ITransactionRunner } from "@/shared/domain/transaction.interface"
import { ITimeWindowRepository } from "@/modules/station/domain/repositories/time-window.repository"
import logger from "@/shared/config/logger.config"

export class CancelBookingUseCase implements ICancelBookingUseCase {
  constructor(
    private readonly bookingRepository: IBookingRepository,
    private readonly bookingStatusLogRepository: IBookingStatusLogRepository,
    private readonly redisQueueService: IBookingQueueService,
    private readonly notificationService: IBookingNotificationService,
    private readonly evaluateAndProcessRefundUseCase?: IEvaluateAndProcessRefundUseCase,
    private readonly transactionRunner?: ITransactionRunner,
    private readonly timeWindowRepository?: ITimeWindowRepository,
    private readonly createSettlementUseCase?: ICreateSettlementUseCase
  ) {}

  async execute(
    userId: string,
    input: CancelBookingInput,
    userRole?: string
  ): Promise<BookingResponseDTO> {
    const booking = await this.bookingRepository.findById(input.bookingId)
    if (!booking) {
      throw new AppError("Booking not found", HTTP_STATUS.NOT_FOUND)
    }

    if (
      booking.status === BookingStatus.IN_SERVICE ||
      booking.status === BookingStatus.SERVICE_COMPLETED ||
      booking.status === BookingStatus.COMPLETED
    ) {
      throw new AppError(
        "Booking cannot be cancelled after wash service has started or completed",
        HTTP_STATUS.BAD_REQUEST
      )
    }

    if (booking.status === BookingStatus.CANCELLED || booking.status === BookingStatus.NO_SHOW) {
      throw new AppError(
        `Booking is already ${booking.status.toLowerCase()}`,
        HTTP_STATUS.BAD_REQUEST
      )
    }

    const isStaffCancellation =
      userRole === "MANAGER" || userRole === "OWNER" || userRole === "ADMIN"

    if (!isStaffCancellation && booking.userId !== userId) {
      throw new AppError("You are not authorized to cancel this booking", HTTP_STATUS.FORBIDDEN)
    }

    const now = new Date()
    const fromStatus = booking.status

    const cancellationReason =
      input.reason ||
      (isStaffCancellation ? "Cancelled by station manager" : "Cancelled by customer")

    booking.cancel(cancellationReason, userId)

    const runCancellationWork = async (session?: unknown) => {
      const updated = await this.bookingRepository.updateWithStatusGuard(
        booking,
        [BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.CHECKED_IN],
        session
      )
      if (!updated) return null

      const statusLog = new BookingStatusLog({
        id: "",
        bookingId: updated.id,
        fromStatus,
        toStatus: BookingStatus.CANCELLED,
        changedBy: userId,
        reason: cancellationReason,
        createdAt: now,
      })
      await this.bookingStatusLogRepository.save(statusLog, session)

      return updated
    }

    const domainBooking = this.transactionRunner
      ? await this.transactionRunner.runInTransaction(runCancellationWork)
      : await runCancellationWork()

    if (!domainBooking) {
      throw new AppError(
        "Cancellation failed. Booking may have already been cancelled or in service.",
        HTTP_STATUS.CONFLICT
      )
    }

    if (this.timeWindowRepository && domainBooking.scheduling?.timeWindowId) {
      try {
        await this.timeWindowRepository.releaseCapacityAtomically(
          domainBooking.scheduling.timeWindowId
        )
      } catch (err) {
        console.error("Failed to release time window capacity on cancellation:", err)
      }
    }

    const responsibility = isStaffCancellation ? "STATION" : "CUSTOMER"
    let refundSucceeded = true
    if (this.evaluateAndProcessRefundUseCase) {
      try {
        await this.evaluateAndProcessRefundUseCase.execute({
          bookingId: domainBooking.id,
          responsibility,
          reason: cancellationReason,
        })
      } catch (refundError) {
        refundSucceeded = false
        logger.error(
          { error: refundError, bookingId: domainBooking.id },
          "[CancelBooking] Booking cancelled but refund processing failed; recorded as FAILED for retry"
        )
      }
    }

    const latestBooking = (await this.bookingRepository.findById(domainBooking.id)) || domainBooking

    // Create owner settlement for any verified retained amount (no refund or partial refund)
    if (refundSucceeded && this.createSettlementUseCase) {
      await this.createRetainedSettlementIfEligible(latestBooking)
    }

    await this.redisQueueService.updateQueueStatus(latestBooking)

    await this.notificationService.notify("BOOKING_CANCELLED", latestBooking)

    return BookingDTOMapper.toDTO(latestBooking)
  }

  private async createRetainedSettlementIfEligible(
    booking: Awaited<ReturnType<IBookingRepository["findById"]>>
  ): Promise<void> {
    if (!booking || !this.createSettlementUseCase) return
    if (booking.paymentStatus !== PaymentStatus.PAID) return
    if (booking.isWalkIn || booking.paymentMethod === PaymentMethod.NO_PAYMENT) return

    const collectedAmount =
      booking.paymentMethod === PaymentMethod.PAY_AT_STATION
        ? booking.depositAmount || 0
        : booking.pricingSnapshot?.totalPrice || 0

    const refundedAmount = booking.refundAmount || 0
    const retainedAmount = Math.max(0, Number((collectedAmount - refundedAmount).toFixed(2)))
    if (retainedAmount <= 0) return

    const { platformCommission, stationSettlement, commissionRate } =
      calculatePlatformCommission(retainedAmount)

    if (stationSettlement <= 0) return

    const ownerId = booking.ownerId || booking.createdByUserId
    if (!ownerId) return

    try {
      await this.createSettlementUseCase.execute({
        ownerId,
        bookingId: booking.id,
        stationId: booking.stationId,
        totalAmount: retainedAmount,
        platformCommission,
        platformCommissionRate: commissionRate,
        stationSettlementAmount: stationSettlement,
        currency: booking.pricingSnapshot?.currency || "INR",
      })
    } catch (err) {
      logger.error(
        { err, bookingId: booking.id, retainedAmount, stationSettlement },
        "[CancelBooking] Failed to create settlement for retained cancellation amount"
      )
    }
  }
}
