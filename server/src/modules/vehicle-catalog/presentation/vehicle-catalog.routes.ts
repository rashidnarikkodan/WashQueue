import { Router } from "express"
import { VehicleCatalogController } from "./vehicle-catalog.controller"
import asyncHandler from "@/shared/utils/async-handler"
import { authenticate } from "@/shared/infrastructure/http/middleware/authenticate"
import { authorize } from "@/shared/infrastructure/http/middleware/authorize"
import { ROLE } from "@/shared/constants/role.constants"
import { API_ROUTES } from "@/shared/constants/route.constants"
import { validateRequest } from "@/shared/infrastructure/http/middleware/validation.middleware"
import { createCategorySchema, updateCategorySchema } from "./schema/category.schema"
import { createClassSchema, updateClassSchema } from "./schema/class.schema"

export const createVehicleCatalogRouter = (
  vehicleCatalogController: VehicleCatalogController
): Router => {
  const router = Router()

  router.get(
    API_ROUTES.VEHICLE_CATALOG.CATEGORIES,
    asyncHandler(vehicleCatalogController.getCategories)
  )
  router.get(
    API_ROUTES.VEHICLE_CATALOG.CATEGORY_BY_ID,
    asyncHandler(vehicleCatalogController.getCategory)
  )

  router.post(
    API_ROUTES.VEHICLE_CATALOG.CATEGORIES,
    authenticate,
    authorize(ROLE.ADMIN),
    validateRequest(createCategorySchema),
    asyncHandler(vehicleCatalogController.createCategory)
  )
  router.patch(
    API_ROUTES.VEHICLE_CATALOG.CATEGORY_BY_ID,
    authenticate,
    authorize(ROLE.ADMIN),
    validateRequest(updateCategorySchema),
    asyncHandler(vehicleCatalogController.updateCategory)
  )
  router.delete(
    API_ROUTES.VEHICLE_CATALOG.CATEGORY_BY_ID,
    authenticate,
    authorize(ROLE.ADMIN),
    asyncHandler(vehicleCatalogController.deleteCategory)
  )

  router.get(API_ROUTES.VEHICLE_CATALOG.CLASSES, asyncHandler(vehicleCatalogController.getClasses))
  router.get(
    API_ROUTES.VEHICLE_CATALOG.CLASS_BY_ID,
    asyncHandler(vehicleCatalogController.getClass)
  )

  router.post(
    API_ROUTES.VEHICLE_CATALOG.CLASSES,
    authenticate,
    authorize(ROLE.ADMIN),
    validateRequest(createClassSchema),
    asyncHandler(vehicleCatalogController.createClass)
  )
  router.put(
    API_ROUTES.VEHICLE_CATALOG.CLASS_BY_ID,
    authenticate,
    authorize(ROLE.ADMIN),
    validateRequest(updateClassSchema),
    asyncHandler(vehicleCatalogController.updateClass)
  )
  router.delete(
    API_ROUTES.VEHICLE_CATALOG.CLASS_BY_ID,
    authenticate,
    authorize(ROLE.ADMIN),
    asyncHandler(vehicleCatalogController.deleteClass)
  )

  return router
}
