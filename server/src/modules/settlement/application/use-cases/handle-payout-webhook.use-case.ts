import { IPayoutRepository } from "../../domain/repositories/payout.repository.interface"
import { ISettlementRepository } from "../../domain/repositories/settlement.repository.interface"
import { SettlementStatus } from "../../domain/entities/Settlement"
import { IPayoutProvider } from "@/shared/application/interfaces/payout-provider.interface"
import { IOwnerRepository } from "@/modules/owner/domain/repositories/owner.repository"
import { INotificationDispatcherService } from "@/modules/notification/notification.module"
import { SocketServerService } from "@/shared/infrastructure/websocket/socket-server.service"
import { SOCKET_EVENTS } from "@/shared/constants/socket-events.constants"
import { applyPayoutOutcome } from "../services/apply-payout-outcome"
import WebhookEventModel from "../../infrastructure/models/webhook-event.model"
import logger from "@/shared/config/logger.config"
import {
  IHandlePayoutWebhookUseCase,
  PayoutWebhookResult,
} from "../interfaces/payout-usecases.interface"

const PROVIDER = "RAZORPAY_X"

interface RazorpayXPayoutWebhookPayload {
  id?: string
  event: string
  created_at?: number
  payload?: {
    payout?: {
      entity?: {
        id?: string
        status?: string
        utr?: string
        failure_reason?: string
      }
    }
  }
}

export class HandlePayoutWebhookUseCase implements IHandlePayoutWebhookUseCase {
  constructor(
    private readonly payoutRepository: IPayoutRepository,
    private readonly settlementRepository: ISettlementRepository,
    private readonly payoutProvider: IPayoutProvider,
    private readonly verifySignature: (rawBody: string, signature: string) => boolean,
    private readonly ownerRepository?: IOwnerRepository,
    private readonly notificationDispatcher?: INotificationDispatcherService
  ) {}

  async execute(rawBody: string, signature: string): Promise<PayoutWebhookResult> {
    if (!signature || !this.verifySignature(rawBody, signature)) {
      logger.error("RazorpayX payout webhook signature verification failed")
      return { success: false, message: "Invalid webhook signature" }
    }

    let event: RazorpayXPayoutWebhookPayload
    try {
      event = JSON.parse(rawBody)
    } catch {
      return { success: false, message: "Malformed webhook payload" }
    }

    const payoutEntity = event.payload?.payout?.entity
    const razorpayPayoutId = payoutEntity?.id
    if (!event.event || !razorpayPayoutId) {
      return { success: false, message: "Webhook payload missing required payout fields" }
    }

    const eventId = event.id || `${razorpayPayoutId}:${event.event}:${event.created_at ?? ""}`

    const isNewEvent = await this.recordEventOnce(eventId, event.event)
    if (!isNewEvent) {
      logger.info({ eventId, eventType: event.event }, "webhook ignored as duplicate")
      return { success: true, message: "Duplicate event ignored" }
    }

    logger.info({ eventId, eventType: event.event, razorpayPayoutId }, "webhook received")

    const status = this.payoutProvider.mapWebhookEventToStatus(event.event)
    if (!status) {
      logger.info({ eventType: event.event }, "webhook ignored: unrecognized event type")
      return { success: true, message: "Event type ignored" }
    }

    const payout = await this.payoutRepository.findByRazorpayPayoutId(razorpayPayoutId)
    if (!payout) {
      logger.warn(
        { razorpayPayoutId },
        "webhook ignored: no local payout found for provider payout id"
      )
      return { success: true, message: "Unknown payout ignored" }
    }

    const settlement = await this.settlementRepository.findById(payout.settlementId)
    if (!settlement) {
      logger.error(
        { payoutId: payout.id, settlementId: payout.settlementId },
        "Payout webhook references a settlement that no longer exists"
      )
      return { success: true, message: "Settlement not found" }
    }

    const previousPayoutStatus = payout.status
    const previousSettlementStatus = settlement.status

    applyPayoutOutcome(payout, settlement, {
      status,
      failureReason: payoutEntity?.failure_reason,
    })

    await this.payoutRepository.save(payout)
    await this.settlementRepository.save(settlement)

    const statusChanged =
      previousPayoutStatus !== payout.status || previousSettlementStatus !== settlement.status

    if (statusChanged) {
      let recipientUserId = settlement.ownerId
      if (this.ownerRepository) {
        try {
          const owner = await this.ownerRepository.findById(settlement.ownerId)
          if (owner?.userId) {
            recipientUserId = owner.userId
          }
        } catch (err) {
          logger.warn(
            { err, ownerId: settlement.ownerId },
            "Failed to resolve owner userId for settlement webhook broadcast"
          )
        }
      }

      if (recipientUserId) {
        try {
          SocketServerService.getInstance().emitToUser(
            recipientUserId,
            SOCKET_EVENTS.SETTLEMENT_UPDATED,
            {
              settlementId: settlement.id,
              payoutId: payout.id,
              bookingId: settlement.bookingId,
              status: settlement.status,
              payoutStatus: payout.status,
              amount: settlement.stationSettlementAmount,
              failureReason: settlement.failureReason,
              processedAt: settlement.processedAt ? settlement.processedAt.toISOString() : null,
            }
          )
        } catch (err) {
          logger.warn(
            { err, settlementId: settlement.id, recipientUserId },
            "Failed to emit SETTLEMENT_UPDATED socket event"
          )
        }

        if (this.notificationDispatcher && previousSettlementStatus !== settlement.status) {
          const notificationPayload = this.buildStatusNotification(
            recipientUserId,
            settlement.id!,
            settlement.bookingId,
            settlement.stationSettlementAmount,
            settlement.status,
            settlement.failureReason
          )
          if (notificationPayload) {
            try {
              await this.notificationDispatcher.dispatch(notificationPayload)
            } catch (err) {
              logger.warn(
                { err, settlementId: settlement.id, recipientUserId },
                "Failed to dispatch settlement webhook notification"
              )
            }
          }
        }
      }
    }

    logger.info(
      {
        payoutId: payout.id,
        settlementId: settlement.id,
        status: payout.status,
        provider: PROVIDER,
      },
      `payout ${payout.status.toLowerCase()}`
    )

    return { success: true }
  }

  private buildStatusNotification(
    recipientId: string,
    settlementId: string,
    bookingId: string,
    amount: number,
    status: SettlementStatus,
    failureReason?: string
  ) {
    if (status === SettlementStatus.PROCESSED) {
      return {
        recipientId,
        type: "PAYMENT" as const,
        title: `Settlement Payout Processed (₹${amount})`,
        message: `Payout of ₹${amount} has been credited to your account.`,
        data: { settlementId, bookingId, amount, url: "/owner/financial-records" },
        actionType: "NAVIGATE" as const,
      }
    }
    if (status === SettlementStatus.FAILED) {
      return {
        recipientId,
        type: "PAYMENT" as const,
        title: `Settlement Payout Failed (₹${amount})`,
        message: failureReason
          ? `Payout of ₹${amount} failed: ${failureReason}`
          : `Payout of ₹${amount} failed. Our team will retry automatically.`,
        data: { settlementId, bookingId, amount, url: "/owner/financial-records" },
        actionType: "NAVIGATE" as const,
      }
    }
    if (status === SettlementStatus.REVERSED) {
      return {
        recipientId,
        type: "PAYMENT" as const,
        title: `Settlement Payout Reversed (₹${amount})`,
        message: failureReason
          ? `Payout of ₹${amount} was reversed: ${failureReason}`
          : `Payout of ₹${amount} was reversed by the bank.`,
        data: { settlementId, bookingId, amount, url: "/owner/financial-records" },
        actionType: "NAVIGATE" as const,
      }
    }
    return null
  }

  private async recordEventOnce(eventId: string, eventType: string): Promise<boolean> {
    try {
      await WebhookEventModel.create({ provider: PROVIDER, eventId, eventType })
      return true
    } catch (error: unknown) {
      const err = error as { code?: number; message?: string }
      if (err?.code === 11000 || err?.message?.includes("E11000")) {
        return false
      }
      throw error
    }
  }
}
