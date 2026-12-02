import { Router } from "express"
import { PaymentController } from "../controllers/payment.controller"
import asyncHandler from "@/shared/utils/async-handler"
import { authenticate } from "@/shared/infrastructure/http/middleware/authenticate"
import { validateRequest } from "@/shared/infrastructure/http/middleware/validation.middleware"
import {
  createPaymentOrderSchema,
  verifyPaymentSchema,
  reservationIdParamSchema,
} from "../schema/payment.schema"

export const createPaymentRouter = (paymentController: PaymentController): Router => {
  const router = Router()

  router.post("/webhook", asyncHandler(paymentController.handleWebhook))

  router.use(authenticate)

  router.post(
    "/create-order",
    validateRequest(createPaymentOrderSchema),
    asyncHandler(paymentController.createOrder)
  )

  router.post(
    "/verify-payment",
    validateRequest(verifyPaymentSchema),
    asyncHandler(paymentController.verifyPayment)
  )

  router.post(
    "/reservations/:reservationId/cancel",
    validateRequest(reservationIdParamSchema, "params"),
    asyncHandler(paymentController.cancelReservation)
  )

  return router
}
