import { GetUsersUseCase } from "./application/use-cases/get-users.use-case"
import { GetUserUseCase } from "./application/use-cases/get-user.use-case"
import { UpdateUserUseCase } from "./application/use-cases/update-user.use-case"
import { GetBookmarksUseCase } from "./application/use-cases/get-bookmarks.use-case"
import { ToggleBookmarkUseCase } from "./application/use-cases/toggle-bookmark.use-case"
import { GetMyProfileUseCase } from "./application/use-cases/get-my-profile.use-case"
import { UserRepository } from "./infrastructure/repository/user.mongo.repository"
import { UserController } from "./presentation/user.controller"
import { createUsersRouter } from "./presentation/user.routes"
import { OwnerMongoRepository } from "../owner/infrastructure/repository/owner.mongo.repository"
import { stationRepository } from "../station/station.module"
import { RedisCacheService } from "@/shared/infrastructure/cache/redis-cache.service"
import { StorageFactory } from "@/shared/infrastructure/storage/storage.factory"
import { MediaUploadService } from "@/shared/application/services/media-upload.service"

export const userRepository = new UserRepository()
const ownerRepository = new OwnerMongoRepository()
const cacheService = new RedisCacheService()
const mediaUploadService = new MediaUploadService(StorageFactory.getStorageService())

const getUsersUseCase = new GetUsersUseCase(userRepository)
const getUserUseCase = new GetUserUseCase(userRepository, ownerRepository)
const updateUserUseCase = new UpdateUserUseCase(userRepository, cacheService)
const getBookmarksUseCase = new GetBookmarksUseCase(userRepository, stationRepository)
const toggleBookmarkUseCase = new ToggleBookmarkUseCase(userRepository)
const getMyProfileUseCase = new GetMyProfileUseCase(userRepository, ownerRepository)

const userController = new UserController(
  getUsersUseCase,
  getUserUseCase,
  updateUserUseCase,
  getBookmarksUseCase,
  toggleBookmarkUseCase,
  getMyProfileUseCase,
  mediaUploadService
)
const router = createUsersRouter(userController)

export default router
