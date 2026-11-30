import { describe, it, expect, vi, beforeEach } from "vitest"
import { CancelBookingUseCase } from "../cancel-booking.use-case"
import {
  Booking,
  BookingStatus,
  PaymentMethod,
  PaymentStatus,
  ServiceType,
} from "../../../domain/entities/Booking"
import { IBookingRepository } from "../../../domain/repositories/booking.repository"
import { IBookingStatusLogRepository } from "../../../domain/repositories/booking-status-log.repository"
import { IBookingQueueService } from "@/modules/queue/application/interfaces/booking-queue.interface"
import { IBookingNotificationService } from "@/modules/notification/notification.module"
import { IEvaluateAndProcessRefundUseCase } from "@/modules/payment/application/interfaces/payment-usecases.interface"
import { ICreateSettlementUseCase } from "@/modules/settlement/application/interfaces/settlement-usecases.interface"
import { calculatePlatformCommission } from "../../../domain/services/CommissionCalculationService"

const makeBooking = (overrides: Partial<ConstructorParameters<typeof Booking>[0]> = {}) =>
  new Booking({
    id: "booking-1",
    bookingNumber: "WQ-TEST-1",
    userId: "user-1",
    ownerId: "owner-1",
    stationId: "station-1",
    vehicleId: "veh-1",
    vehicleSnapshot: {
      vehicleCategoryId: "cat-1",
      vehicleClassId: "cls-1",
    },
    serviceType: ServiceType.FULL,
    extraServices: [],
    isWalkIn: false,
    scheduling: {
      timeWindowId: "tw-1",
      windowStart: new Date(Date.now() + 3600000),
      windowEnd: new Date(Date.now() + 7200000),
    },
    pricingSnapshot: {
      basePrice: 1000,
      extraPrice: 0,
      totalPrice: 1000,
      currency: "INR",
    },
    paymentMethod: PaymentMethod.ONLINE,
    paymentStatus: PaymentStatus.PAID,
    depositAmount: 1000,
    cashAmount: 0,
    refundAmount: 0,
    qr: { qrTokenHash: "hash", qrExpiresAt: new Date(Date.now() + 86400000) },
    settlement: { platformCommission: 150, stationSettlement: 850 },
    status: BookingStatus.CONFIRMED,
    createdByUserId: "user-1",
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  })

describe("CancelBookingUseCase – Retained Amount Settlement", () => {
  let bookingRepo: IBookingRepository
  let statusLogRepo: IBookingStatusLogRepository
  let queueService: IBookingQueueService
  let notificationService: IBookingNotificationService
  let refundUseCase: IEvaluateAndProcessRefundUseCase
  let createSettlementUseCase: ICreateSettlementUseCase

  beforeEach(() => {
    bookingRepo = {
      findById: vi.fn(),
      updateWithStatusGuard: vi.fn(),
    } as unknown as IBookingRepository

    statusLogRepo = {
      save: vi.fn().mockResolvedValue(undefined),
    } as unknown as IBookingStatusLogRepository

    queueService = {
      updateQueueStatus: vi.fn().mockResolvedValue(undefined),
    } as unknown as IBookingQueueService

    notificationService = {
      notify: vi.fn().mockResolvedValue(undefined),
    } as unknown as IBookingNotificationService

    refundUseCase = {
      execute: vi.fn().mockResolvedValue({ refundAmount: 0 }),
    } as unknown as IEvaluateAndProcessRefundUseCase

    createSettlementUseCase = {
      execute: vi.fn().mockResolvedValue({}),
    } as unknown as ICreateSettlementUseCase
  })

  it("creates settlement for full retained amount when cancelled with no refund", async () => {
    const initial = makeBooking({ refundAmount: 0, paymentStatus: PaymentStatus.PAID })
    const afterCancel = makeBooking({
      status: BookingStatus.CANCELLED,
      refundAmount: 0,
      paymentStatus: PaymentStatus.PAID,
    })

    ;(bookingRepo.findById as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce(initial)
      .mockResolvedValueOnce(afterCancel)
    ;(bookingRepo.updateWithStatusGuard as ReturnType<typeof vi.fn>).mockResolvedValue(afterCancel)

    const useCase = new CancelBookingUseCase(
      bookingRepo,
      statusLogRepo,
      queueService,
      notificationService,
      refundUseCase,
      undefined,
      undefined,
      createSettlementUseCase
    )

    await useCase.execute("user-1", { bookingId: "booking-1", reason: "No show" }, "CUSTOMER")

    const expected = calculatePlatformCommission(1000)
    expect(createSettlementUseCase.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        bookingId: "booking-1",
        ownerId: "owner-1",
        totalAmount: 1000,
        platformCommission: expected.platformCommission,
        stationSettlementAmount: expected.stationSettlement,
      })
    )
  })

  it("creates settlement only for retained amount when cancelled with partial refund", async () => {
    const initial = makeBooking({ refundAmount: 0, paymentStatus: PaymentStatus.PAID })
    const afterPartialRefund = makeBooking({
      status: BookingStatus.CANCELLED,
      refundAmount: 400,
      paymentStatus: PaymentStatus.PAID,
    })

    ;(bookingRepo.findById as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce(initial)
      .mockResolvedValueOnce(afterPartialRefund)
    ;(bookingRepo.updateWithStatusGuard as ReturnType<typeof vi.fn>).mockResolvedValue(
      afterPartialRefund
    )

    const useCase = new CancelBookingUseCase(
      bookingRepo,
      statusLogRepo,
      queueService,
      notificationService,
      refundUseCase,
      undefined,
      undefined,
      createSettlementUseCase
    )

    await useCase.execute("user-1", { bookingId: "booking-1", reason: "Late cancel" }, "CUSTOMER")

    const expected = calculatePlatformCommission(600)
    expect(createSettlementUseCase.execute).toHaveBeenCalledWith(
      expect.objectContaining({
        bookingId: "booking-1",
        totalAmount: 600,
        platformCommission: expected.platformCommission,
        stationSettlementAmount: expected.stationSettlement,
      })
    )
  })

  it("does NOT create settlement when cancelled with full refund", async () => {
    const initial = makeBooking({ refundAmount: 0, paymentStatus: PaymentStatus.PAID })
    const afterFullRefund = makeBooking({
      status: BookingStatus.CANCELLED,
      refundAmount: 1000,
      paymentStatus: PaymentStatus.REFUNDED,
    })

    ;(bookingRepo.findById as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce(initial)
      .mockResolvedValueOnce(afterFullRefund)
    ;(bookingRepo.updateWithStatusGuard as ReturnType<typeof vi.fn>).mockResolvedValue(
      afterFullRefund
    )

    const useCase = new CancelBookingUseCase(
      bookingRepo,
      statusLogRepo,
      queueService,
      notificationService,
      refundUseCase,
      undefined,
      undefined,
      createSettlementUseCase
    )

    await useCase.execute("user-1", { bookingId: "booking-1", reason: "Station closed" }, "OWNER")

    expect(createSettlementUseCase.execute).not.toHaveBeenCalled()
  })

  it("does NOT create settlement when refund evaluation fails", async () => {
    const initial = makeBooking({ refundAmount: 0, paymentStatus: PaymentStatus.PAID })
    const cancelled = makeBooking({
      status: BookingStatus.CANCELLED,
      refundAmount: 0,
      paymentStatus: PaymentStatus.PAID,
    })

    ;(bookingRepo.findById as ReturnType<typeof vi.fn>)
      .mockResolvedValueOnce(initial)
      .mockResolvedValueOnce(cancelled)
    ;(bookingRepo.updateWithStatusGuard as ReturnType<typeof vi.fn>).mockResolvedValue(cancelled)
    ;(refundUseCase.execute as ReturnType<typeof vi.fn>).mockRejectedValue(
      new Error("Wallet service unavailable")
    )

    const useCase = new CancelBookingUseCase(
      bookingRepo,
      statusLogRepo,
      queueService,
      notificationService,
      refundUseCase,
      undefined,
      undefined,
      createSettlementUseCase
    )

    await useCase.execute("user-1", { bookingId: "booking-1", reason: "Cancel" }, "CUSTOMER")

    expect(createSettlementUseCase.execute).not.toHaveBeenCalled()
  })
})
