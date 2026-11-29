import { Router } from "express"
import { AnalyticsController } from "./analytics.controller"
import asyncHandler from "@/shared/utils/async-handler"
import { authenticate } from "@/shared/infrastructure/http/middleware/authenticate"
import { authorize } from "@/shared/infrastructure/http/middleware/authorize"
import { ROLE } from "@/shared/constants/role.constants"

export const createAnalyticsRouter = (analyticsController: AnalyticsController): Router => {
  const router = Router()

  router.use(authenticate)

  router.get("/admin", authorize(ROLE.ADMIN), asyncHandler(analyticsController.getAdminDashboard))

  router.get(
    "/owner",
    authorize(ROLE.OWNER, ROLE.ADMIN),
    asyncHandler(analyticsController.getOwnerDashboard)
  )

  router.get(
    "/owner/export",
    authorize(ROLE.OWNER, ROLE.ADMIN),
    asyncHandler(analyticsController.exportOwnerAnalytics)
  )

  router.get(
    "/manager",
    authorize(ROLE.MANAGER, ROLE.OWNER, ROLE.ADMIN),
    asyncHandler(analyticsController.getManagerDashboard)
  )

  return router
}
