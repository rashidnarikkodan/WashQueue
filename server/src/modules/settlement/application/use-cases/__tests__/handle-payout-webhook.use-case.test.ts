import { describe, it, expect, vi, beforeEach } from "vitest"
import { HandlePayoutWebhookUseCase } from "../handle-payout-webhook.use-case"
import { Payout, PayoutStatus, PAYOUT_PROVIDER_RAZORPAY_X } from "../../../domain/entities/Payout"
import { Settlement, SettlementStatus } from "../../../domain/entities/Settlement"
import { IPayoutRepository } from "../../../domain/repositories/payout.repository.interface"
import { ISettlementRepository } from "../../../domain/repositories/settlement.repository.interface"
import { IPayoutProvider } from "@/shared/application/interfaces/payout-provider.interface"
import { IOwnerRepository } from "@/modules/owner/domain/repositories/owner.repository"
import { INotificationDispatcherService } from "@/modules/notification/notification.module"
import WebhookEventModel from "../../../infrastructure/models/webhook-event.model"
import { SocketServerService } from "@/shared/infrastructure/websocket/socket-server.service"

describe("HandlePayoutWebhookUseCase", () => {
  let payoutRepo: IPayoutRepository
  let settlementRepo: ISettlementRepository
  let payoutProvider: IPayoutProvider
  let ownerRepo: IOwnerRepository
  let notificationDispatcher: INotificationDispatcherService
  let verifySignature: ReturnType<typeof vi.fn<(rawBody: string, signature: string) => boolean>>
  let emitToUserMock: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.restoreAllMocks()

    payoutRepo = {
      save: vi.fn().mockImplementation(async (p) => p),
      findById: vi.fn(),
      findBySettlementId: vi.fn(),
      findByRazorpayPayoutId: vi.fn(),
    } as unknown as IPayoutRepository

    settlementRepo = {
      save: vi.fn().mockImplementation(async (s) => s),
      findById: vi.fn(),
    } as unknown as ISettlementRepository

    payoutProvider = {
      mapWebhookEventToStatus: vi.fn().mockReturnValue(PayoutStatus.PROCESSED),
    } as unknown as IPayoutProvider

    ownerRepo = {
      findById: vi.fn().mockResolvedValue({ id: "owner-1", userId: "user-owner-1" }),
    } as unknown as IOwnerRepository

    notificationDispatcher = {
      dispatch: vi.fn().mockResolvedValue(undefined),
    } as unknown as INotificationDispatcherService

    verifySignature = vi.fn().mockReturnValue(true)

    emitToUserMock = vi.fn()
    vi.spyOn(SocketServerService, "getInstance").mockReturnValue({
      emitToUser: emitToUserMock,
    } as unknown as SocketServerService)
  })

  it("rejects invalid webhook signatures", async () => {
    verifySignature.mockReturnValue(false)
    const useCase = new HandlePayoutWebhookUseCase(
      payoutRepo,
      settlementRepo,
      payoutProvider,
      verifySignature,
      ownerRepo,
      notificationDispatcher
    )

    const result = await useCase.execute("{}", "bad-sig")
    expect(result).toEqual({ success: false, message: "Invalid webhook signature" })
    expect(payoutRepo.save).not.toHaveBeenCalled()
    expect(emitToUserMock).not.toHaveBeenCalled()
  })

  it("ignores duplicate webhook deliveries idempotently", async () => {
    vi.spyOn(WebhookEventModel, "create").mockRejectedValue({ code: 11000 })
    const useCase = new HandlePayoutWebhookUseCase(
      payoutRepo,
      settlementRepo,
      payoutProvider,
      verifySignature,
      ownerRepo,
      notificationDispatcher
    )

    const payload = JSON.stringify({
      id: "evt_1",
      event: "payout.processed",
      payload: { payout: { entity: { id: "pout_1" } } },
    })

    const result = await useCase.execute(payload, "valid-sig")
    expect(result).toEqual({ success: true, message: "Duplicate event ignored" })
    expect(payoutRepo.save).not.toHaveBeenCalled()
    expect(emitToUserMock).not.toHaveBeenCalled()
    expect(notificationDispatcher.dispatch).not.toHaveBeenCalled()
  })

  it("persists status update, emits SETTLEMENT_UPDATED to owner userId, and sends one notification", async () => {
    vi.spyOn(WebhookEventModel, "create").mockResolvedValue({} as never)

    const payout = new Payout({
      id: "payout-1",
      settlementId: "stl-1",
      ownerId: "owner-1",
      provider: PAYOUT_PROVIDER_RAZORPAY_X,
      amount: 450,
      currency: "INR",
      status: PayoutStatus.PROCESSING,
      idempotencyKey: "stl-stl-1",
      razorpayPayoutId: "pout_1",
      createdAt: new Date(),
    })

    const settlement = new Settlement({
      id: "stl-1",
      bookingId: "booking-1",
      ownerId: "owner-1",
      stationId: "station-1",
      totalAmount: 500,
      platformCommission: 50,
      stationSettlementAmount: 450,
      currency: "INR",
      status: SettlementStatus.PENDING,
      retryCount: 0,
      createdAt: new Date(),
    })

    ;(payoutRepo.findByRazorpayPayoutId as ReturnType<typeof vi.fn>).mockResolvedValue(payout)
    ;(settlementRepo.findById as ReturnType<typeof vi.fn>).mockResolvedValue(settlement)

    const useCase = new HandlePayoutWebhookUseCase(
      payoutRepo,
      settlementRepo,
      payoutProvider,
      verifySignature,
      ownerRepo,
      notificationDispatcher
    )

    const payload = JSON.stringify({
      id: "evt_2",
      event: "payout.processed",
      payload: { payout: { entity: { id: "pout_1" } } },
    })

    const result = await useCase.execute(payload, "valid-sig")
    expect(result).toEqual({ success: true })
    expect(payoutRepo.save).toHaveBeenCalledTimes(1)
    expect(settlementRepo.save).toHaveBeenCalledTimes(1)
    expect(emitToUserMock).toHaveBeenCalledWith(
      "user-owner-1",
      "SETTLEMENT_UPDATED",
      expect.objectContaining({
        settlementId: "stl-1",
        status: SettlementStatus.PROCESSED,
      })
    )
    expect(notificationDispatcher.dispatch).toHaveBeenCalledTimes(1)
  })
})
