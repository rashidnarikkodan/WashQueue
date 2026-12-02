import { Router } from "express"
import asyncHandler from "@/shared/utils/async-handler"
import { ChatController } from "../controllers/chat.controller"
import { authenticate } from "@/shared/infrastructure/http/middleware/authenticate"
import { validateRequest } from "@/shared/infrastructure/http/middleware/validation.middleware"
import { askChatSchema } from "../schema/chat.schema"

export const createChatRoutes = (controller: ChatController): Router => {
  const router = Router()

  router.post(
    "/",
    authenticate,
    validateRequest(askChatSchema, "body"),
    asyncHandler(controller.ask)
  )

  return router
}
