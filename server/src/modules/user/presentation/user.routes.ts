import { Router } from "express"
import { UserController } from "./user.controller"
import asyncHandler from "@/shared/utils/async-handler"
import { authenticate } from "@/shared/infrastructure/http/middleware/authenticate"
import { authorize } from "@/shared/infrastructure/http/middleware/authorize"
import { ROLE } from "@/shared/constants/role.constants"
import { API_ROUTES } from "@/shared/constants/route.constants"
import { validateRequest } from "@/shared/infrastructure/http/middleware/validation.middleware"
import { avatarUpload } from "@/shared/infrastructure/multer/multer.middleware"
import { updateUserSchema } from "./schema/update-user.schema"
import { usersQuerySchema } from "./schema/get-users.schema"

export const createUsersRouter = (userController: UserController): Router => {
  const router = Router()

  router.get(
    API_ROUTES.USERS.GET_ALL,
    authenticate,
    authorize(ROLE.ADMIN),
    validateRequest(usersQuerySchema, "query"),
    asyncHandler(userController.getUsers)
  )
  router.get(API_ROUTES.USERS.ME_PROFILE, authenticate, asyncHandler(userController.getMyProfile))
  router.get(API_ROUTES.USERS.BOOKMARKS, authenticate, asyncHandler(userController.getBookmarks))
  router.get(
    API_ROUTES.USERS.EXPORT,
    authenticate,
    authorize(ROLE.ADMIN),
    validateRequest(usersQuerySchema, "query"),
    asyncHandler(userController.exportUsers)
  )
  router.post(
    API_ROUTES.USERS.TOGGLE_BOOKMARK,
    authenticate,
    asyncHandler(userController.toggleBookmark)
  )
  router.get(
    API_ROUTES.USERS.GET_BY_ID,
    authenticate,
    authorize(ROLE.ADMIN),
    asyncHandler(userController.getUser)
  )
  router.patch(
    API_ROUTES.USERS.UPDATE,
    authenticate,
    avatarUpload,
    validateRequest(updateUserSchema, "body"),
    asyncHandler(userController.updateUser)
  )

  return router
}
