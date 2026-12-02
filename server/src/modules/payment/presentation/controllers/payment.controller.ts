import { Request, Response } from "express"
import { AuthenticatedRequest } from "@/shared/infrastructure/http/middleware/authenticate"
import { HTTP_STATUS } from "@/shared/constants/http.constants"
import { ERROR_MESSAGES } from "@/shared/constants/error.constants"
import { UnauthorizedError } from "@/shared/domain/errors/unauthorized-error"
import { BadRequestError } from "@/shared/domain/errors/bad-request-error"
import success from "@/shared/utils/success"
import {
  ICreateBookingReservationUseCase,
  IConfirmBookingReservationUseCase,
  ICancelBookingReservationUseCase,
  IProcessRazorpayWebhookUseCase,
} from "../../application/interfaces/payment-usecases.interface"
import { PaymentDTOMapper } from "../../application/mappers/payment-dto.mapper"

export class PaymentController {
  constructor(
    private readonly createBookingReservationUseCase: ICreateBookingReservationUseCase,
    private readonly confirmBookingReservationUseCase: IConfirmBookingReservationUseCase,
    private readonly cancelBookingReservationUseCase: ICancelBookingReservationUseCase,
    private readonly processRazorpayWebhookUseCase: IProcessRazorpayWebhookUseCase
  ) {}

  createOrder = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const userId = req.user?.userId
    if (!userId) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const result = await this.createBookingReservationUseCase.execute(userId, req.body)

    success(
      res,
      PaymentDTOMapper.toOrderDTO(result),
      HTTP_STATUS.OK,
      "Payment order created successfully"
    )
  }

  verifyPayment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature, paymentMethod } = req.body

    const bookingDto = await this.confirmBookingReservationUseCase.execute({
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      paymentMethod,
    })

    success(
      res,
      PaymentDTOMapper.toVerificationDTO(bookingDto, razorpay_order_id, razorpay_payment_id),
      HTTP_STATUS.OK,
      "Payment verified and booking confirmed successfully"
    )
  }

  cancelReservation = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    const userId = req.user?.userId
    if (!userId) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const { reservationId } = req.params as { reservationId: string }

    await this.cancelBookingReservationUseCase.execute(reservationId, userId)

    success(res, null, HTTP_STATUS.OK, "Reservation cancelled successfully")
  }

  handleWebhook = async (req: Request, res: Response): Promise<void> => {
    const signature = req.headers["x-razorpay-signature"] as string
    if (!signature) {
      throw new BadRequestError("Missing x-razorpay-signature header")
    }

    const capturedRawBody = (req as Request & { rawBody?: Buffer }).rawBody
    const rawBody =
      typeof req.body === "string"
        ? req.body
        : capturedRawBody
          ? capturedRawBody.toString("utf-8")
          : JSON.stringify(req.body)
    const result = await this.processRazorpayWebhookUseCase.execute(rawBody, signature)

    if (!result.success) {
      throw new BadRequestError(result.message || "Webhook processing failed")
    }

    success(res, result, HTTP_STATUS.OK, "Webhook processed successfully")
  }
}
