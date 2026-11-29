import { Router } from "express"
import { AuthController } from "./auth.controller"
import asyncHandler from "@/shared/utils/async-handler"
import { validateRequest } from "@/shared/infrastructure/http/middleware/validation.middleware"
import { authenticate } from "@/shared/infrastructure/http/middleware/authenticate"
import { loginSchema } from "./schema/login.schema"
import { signupSchema } from "./schema/signup.schema"
import { verifyOtpSchema } from "./schema/verify-otp.schema"
import { forgotPasswordSchema } from "./schema/forgot-password.schema"
import { resetPasswordSchema } from "./schema/reset-password.schema"
import { changePasswordSchema } from "./schema/change-password.schema"
import { resendOtpSchema } from "./schema/resend-otp.schema"
import { API_ROUTES } from "@/shared/constants/route.constants"

export const createAuthRouter = (authController: AuthController): Router => {
  const router = Router()

  router.post(
    API_ROUTES.AUTH.SIGNUP,
    validateRequest(signupSchema, "body"),
    asyncHandler(authController.signup)
  )

  router.post(
    API_ROUTES.AUTH.LOGIN,
    validateRequest(loginSchema, "body"),
    asyncHandler(authController.login)
  )

  router.post(
    API_ROUTES.AUTH.VERIFY_OTP,
    validateRequest(verifyOtpSchema, "body"),
    asyncHandler(authController.verifyOtp)
  )

  router.post(API_ROUTES.AUTH.GOOGLE, asyncHandler(authController.googleAuth))

  router.post(API_ROUTES.AUTH.REFRESH_TOKEN, asyncHandler(authController.refreshToken))

  router.get(API_ROUTES.AUTH.ME, authenticate, asyncHandler(authController.me))

  router.post(API_ROUTES.AUTH.LOGOUT, authenticate, asyncHandler(authController.logout))

  router.post(
    API_ROUTES.AUTH.FORGOT_PASSWORD,
    validateRequest(forgotPasswordSchema),
    asyncHandler(authController.forgotPassword)
  )

  router.post(
    API_ROUTES.AUTH.RESET_PASSWORD,
    validateRequest(resetPasswordSchema),
    asyncHandler(authController.resetPassword)
  )

  router.patch(
    API_ROUTES.AUTH.CHANGE_PASSWORD,
    authenticate,
    validateRequest(changePasswordSchema, "body"),
    asyncHandler(authController.changePassword)
  )

  router.post(
    API_ROUTES.AUTH.RESEND_OTP,
    validateRequest(resendOtpSchema, "body"),
    asyncHandler(authController.resendOtp)
  )

  return router
}
