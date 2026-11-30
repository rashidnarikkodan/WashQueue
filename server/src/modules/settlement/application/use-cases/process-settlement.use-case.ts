import { NotFoundError } from "@/shared/domain/errors/not-found-error"
import { ConflictError } from "@/shared/domain/errors/conflict-error"
import {
  Settlement,
  SettlementHoldReason,
  SettlementStatus,
} from "../../domain/entities/Settlement"
import { Payout, PayoutStatus, PAYOUT_PROVIDER_RAZORPAY_X } from "../../domain/entities/Payout"
import { ISettlementRepository } from "../../domain/repositories/settlement.repository.interface"
import { IPayoutRepository } from "../../domain/repositories/payout.repository.interface"
import { IProcessSettlementUseCase } from "../interfaces/settlement-usecases.interface"
import { IOwnerRepository } from "@/modules/owner/domain/repositories/owner.repository"
import { IBookingRepository } from "@/modules/booking/domain/repositories/booking.repository"
import {
  IPayoutProvider,
  PayoutProviderError,
  PayoutProviderResult,
} from "@/shared/application/interfaces/payout-provider.interface"
import {
  BookingStatus,
  PaymentMethod,
  PaymentStatus,
} from "@/modules/booking/domain/entities/Booking"
import { applyPayoutOutcome } from "../services/apply-payout-outcome"
import { ensureOwnerPayoutAccount } from "@/modules/owner/application/services/ensure-owner-payout-account.service"
import logger from "@/shared/config/logger.config"
import { INotificationDispatcherService } from "@/modules/notification/notification.module"

export class ProcessSettlementUseCase implements IProcessSettlementUseCase {
  constructor(
    private readonly settlementRepository: ISettlementRepository,
    private readonly payoutRepository: IPayoutRepository,
    private readonly ownerRepository: IOwnerRepository,
    private readonly payoutProvider: IPayoutProvider,
    private readonly bookingRepository?: IBookingRepository,
    private readonly notificationDispatcher?: INotificationDispatcherService
  ) {}

  async execute(settlementId: string): Promise<Settlement> {
    const settlement = await this.settlementRepository.findById(settlementId)
    if (!settlement) {
      throw new NotFoundError("Settlement record not found")
    }

    // Idempotency: Already processed
    if (settlement.status === SettlementStatus.PROCESSED) {
      return settlement
    }

    // Idempotency: Already in flight
    if (settlement.status === SettlementStatus.PROCESSING) {
      throw new ConflictError("Settlement is currently being processed by another transaction")
    }

    let owner = null
    if (settlement.ownerId) {
      owner = await this.ownerRepository.findById(settlement.ownerId)
    }

    let booking = null
    if (this.bookingRepository && settlement.bookingId) {
      booking = await this.bookingRepository.findById(settlement.bookingId)
      if (!owner && booking?.ownerId) {
        owner = await this.ownerRepository.findById(booking.ownerId)
      }
    }

    if (!owner) {
      settlement.markFailed("Owner associated with this settlement was not found")
      await this.settlementRepository.save(settlement)
      logger.warn(
        { settlementId: settlement.id, ownerId: settlement.ownerId },
        "Settlement marked FAILED: owner not found"
      )
      return settlement
    }

    // for walkin or in hand cash bookings - need to mark processed with no issues
    if (booking) {
      const isOfflineCash =
        booking.isWalkIn ||
        booking.paymentMethod === PaymentMethod.NO_PAYMENT ||
        (booking.paymentMethod === PaymentMethod.PAY_AT_STATION && booking.depositAmount === 0)

      if (isOfflineCash) {
        settlement.markProcessed()
        logger.info(
          { settlementId: settlement.id, bookingId: booking.id },
          "Settlement processed: offline cash collected by station, no payout required"
        )
        return await this.settlementRepository.save(settlement)
      }

      if (booking.paymentStatus === PaymentStatus.REFUNDED) {
        settlement.markReversed("Booking was refunded in full; payout cancelled")
        logger.warn(
          { settlementId: settlement.id, bookingId: booking.id },
          "Settlement marked REVERSED: booking is fully refunded"
        )
        return await this.settlementRepository.save(settlement)
      }

      if (booking.status === BookingStatus.CANCELLED) {
        const collectedAmount =
          booking.paymentMethod === PaymentMethod.PAY_AT_STATION
            ? booking.depositAmount || 0
            : booking.pricingSnapshot?.totalPrice || 0
        const retainedAmount = Math.max(
          0,
          Number((collectedAmount - (booking.refundAmount || 0)).toFixed(2))
        )
        if (
          booking.paymentStatus !== PaymentStatus.PAID ||
          retainedAmount <= 0 ||
          settlement.stationSettlementAmount > retainedAmount
        ) {
          settlement.markFailed(
            "Cancelled booking has insufficient retained balance for this settlement"
          )
          logger.warn(
            {
              settlementId: settlement.id,
              bookingId: booking.id,
              retainedAmount,
              settlementAmount: settlement.stationSettlementAmount,
            },
            "Settlement blocked: cancelled booking retained balance mismatch"
          )
          return await this.settlementRepository.save(settlement)
        }
      }
    }

    if (!owner.razorpayFundAccountId) {
      try {
        await ensureOwnerPayoutAccount(owner, this.payoutProvider)
        await this.ownerRepository.save(owner)
        logger.info(
          { ownerId: owner.id, fundAccountId: owner.razorpayFundAccountId },
          "RazorpayX payout destination resolved for owner during settlement processing"
        )
      } catch (err: unknown) {
        logger.warn(
          { err, ownerId: owner.id },
          "Failed to resolve RazorpayX payout destination during settlement processing"
        )
      }
    }

    if (!owner.razorpayFundAccountId) {
      settlement.markHeld(SettlementHoldReason.MISSING_PAYOUT_ACCOUNT)
      await this.settlementRepository.save(settlement)
      logger.warn(
        { settlementId: settlement.id, ownerId: owner.id },
        "Settlement marked HELD: owner has no RazorpayX payout destination"
      )
      return settlement
    }

    const amountInPaise = Math.round(settlement.stationSettlementAmount * 100)

    if (amountInPaise <= 0) {
      settlement.markProcessed()
      return await this.settlementRepository.save(settlement)
    }

    const guardedSettlement = await this.settlementRepository.updateStatusWithGuard(
      settlement.id!,
      SettlementStatus.PROCESSING,
      [SettlementStatus.PENDING, SettlementStatus.FAILED, SettlementStatus.HELD]
    )

    if (!guardedSettlement) {
      throw new ConflictError(
        "Settlement is already processing or has already reached final status"
      )
    }

    const payout = await this.getOrCreatePayout(guardedSettlement, owner.id!, amountInPaise)
    guardedSettlement.setPayoutId(payout.id!)

    logger.info(
      { settlementId: guardedSettlement.id, payoutId: payout.id, ownerId: owner.id },
      "Settlement claimed for payout processing"
    )

    try {
      let providerResult: PayoutProviderResult
      if (payout.razorpayPayoutId) {
        providerResult = await this.payoutProvider.getPayout(payout.razorpayPayoutId)
      } else {
        const idempotencySuffix = payout.nextIdempotencySuffix()
        logger.info({ payoutId: payout.id, idempotencySuffix }, "Payout creation attempted")
        try {
          providerResult = await this.payoutProvider.createPayout({
            fundAccountId: owner.razorpayFundAccountId,
            amountInPaise,
            currency: guardedSettlement.currency,
            referenceId: `${payout.idempotencyKey}-${idempotencySuffix}`,
            narration: `Settlement ${String(guardedSettlement.bookingId).slice(-8)}`,
          })
        } catch (err: unknown) {
          payout.recordAttemptOutcome(err instanceof PayoutProviderError ? err.retryable : false)
          throw err
        }
        payout.attachProviderReference(providerResult.providerPayoutId)
        logger.info(
          { payoutId: payout.id, providerPayoutId: providerResult.providerPayoutId },
          "Payout created"
        )
      }

      logger.info(providerResult)

      applyPayoutOutcome(payout, guardedSettlement, providerResult)

      if (
        this.notificationDispatcher &&
        owner.userId &&
        guardedSettlement.status === SettlementStatus.PROCESSED
      ) {
        try {
          await this.notificationDispatcher.dispatch({
            recipientId: owner.userId,
            type: "PAYMENT",
            title: `Settlement Payout Processed (₹${guardedSettlement.stationSettlementAmount})`,
            message: `Payout of ₹${guardedSettlement.stationSettlementAmount} has been processed for booking #${guardedSettlement.bookingId}.`,
            data: {
              settlementId: guardedSettlement.id,
              bookingId: guardedSettlement.bookingId,
              amount: guardedSettlement.stationSettlementAmount,
              url: "/owner/financial-records",
            },
            actionType: "NAVIGATE",
          })
        } catch {
          // Non-blocking
        }
      }
    } catch (error: unknown) {
      const errMessage = error instanceof Error ? error.message : "Failed to create payout"
      guardedSettlement.markFailed(errMessage)
      logger.error(
        { err: error, settlementId: guardedSettlement.id, payoutId: payout.id },
        "Payout processing failed for settlement"
      )
    }

    await this.payoutRepository.save(payout)
    return await this.settlementRepository.save(guardedSettlement)
  }

  private async getOrCreatePayout(
    settlement: Settlement,
    ownerId: string,
    amountInPaise: number
  ): Promise<Payout> {
    const existing = await this.payoutRepository.findBySettlementId(settlement.id!)
    if (existing) {
      return existing
    }

    const payout = new Payout({
      settlementId: settlement.id!,
      ownerId,
      provider: PAYOUT_PROVIDER_RAZORPAY_X,
      amount: amountInPaise / 100,
      currency: settlement.currency,
      status: PayoutStatus.PENDING,
      idempotencyKey: `stl-${settlement.id}`,
      createdAt: new Date(),
    })

    try {
      return await this.payoutRepository.save(payout)
    } catch (error: unknown) {
      const err = error as { code?: number; message?: string }
      if (err?.code === 11000 || err?.message?.includes("E11000")) {
        const raced = await this.payoutRepository.findBySettlementId(settlement.id!)
        if (raced) {
          return raced
        }
      }
      throw error
    }
  }
}
