import { BookingNotificationService } from "./infrastructure/services/booking-notification.service"
import { NotificationMongoRepository } from "./infrastructure/repositories/notification.mongo.repository"
import { NotificationDispatcherService } from "./infrastructure/services/notification-dispatcher.service"
import { INotificationDispatcherService } from "./application/interfaces/notification-services.interface"
import { CreateNotificationUseCase } from "./application/use-cases/create-notification.use-case"
import { GetNotificationsUseCase } from "./application/use-cases/get-notifications.use-case"
import { GetNotificationByIdUseCase } from "./application/use-cases/get-notification-by-id.use-case"
import { MarkNotificationAsReadUseCase } from "./application/use-cases/mark-read.use-case"
import { MarkAllNotificationsAsReadUseCase } from "./application/use-cases/mark-all-read.use-case"
import { MarkNotificationAsActionedUseCase } from "./application/use-cases/mark-actioned.use-case"
import { DeleteNotificationUseCase } from "./application/use-cases/delete-notification.use-case"
import { GetUnreadNotificationCountUseCase } from "./application/use-cases/get-unread-notification-count.use-case"
import { NotificationController } from "./presentation/notification.controller"
import { createNotificationRouter } from "./presentation/notification.routes"
import { MailService } from "@/shared/application/services/mail.service"
import { UserRepository } from "../user/infrastructure/repository/user.mongo.repository"
import { StationMongoRepository } from "../station/infrastructure/repositories/station.mongo.repository"
import { SocketServerService } from "@/shared/infrastructure/websocket/socket-server.service"

// Repository (Data Access)
export const notificationRepository = new NotificationMongoRepository()

// Notification Dispatcher Service (Persistent + WebSocket Events)
export const notificationDispatcherService: INotificationDispatcherService =
  new NotificationDispatcherService(notificationRepository)

// Use Cases (Application Layer)
export const createNotificationUseCase = new CreateNotificationUseCase(notificationRepository)
export const getNotificationsUseCase = new GetNotificationsUseCase(notificationRepository)
export const getNotificationByIdUseCase = new GetNotificationByIdUseCase(notificationRepository)
export const markNotificationAsReadUseCase = new MarkNotificationAsReadUseCase(
  notificationRepository
)
export const markAllNotificationsAsReadUseCase = new MarkAllNotificationsAsReadUseCase(
  notificationRepository
)
export const markNotificationAsActionedUseCase = new MarkNotificationAsActionedUseCase(
  notificationRepository
)
export const deleteNotificationUseCase = new DeleteNotificationUseCase(notificationRepository)
export const getUnreadNotificationCountUseCase = new GetUnreadNotificationCountUseCase(
  notificationRepository
)

// Controller (Presentation Layer)
export const notificationController = new NotificationController(
  createNotificationUseCase,
  getNotificationsUseCase,
  getNotificationByIdUseCase,
  markNotificationAsReadUseCase,
  markAllNotificationsAsReadUseCase,
  markNotificationAsActionedUseCase,
  deleteNotificationUseCase,
  getUnreadNotificationCountUseCase
)

// Router
export const notificationRouter = createNotificationRouter(notificationController)

// Dependencies for BookingNotificationService
const mailService = new MailService()
const userRepository = new UserRepository()
const stationRepository = new StationMongoRepository()

// Booking notification service wired with dispatcher, mailer, user repo, station repo, and realtime publisher
export const bookingNotificationService = new BookingNotificationService(
  notificationDispatcherService,
  mailService,
  userRepository,
  stationRepository,
  SocketServerService.getInstance()
)

export type {
  IBookingNotificationService,
  INotificationDispatcherService,
  NotificationEventType,
} from "./application/interfaces/notification-services.interface"

export * from "./domain/types/notification.types"
export * from "./domain/entities/Notification"
export * from "./domain/repositories/notification.repository.interface"
export * from "./application/interfaces/notification-usecases.interface"
export * from "./application/dtos/create-notification.dto"
export * from "./application/dtos/get-notifications.dto"
export * from "./application/dtos/notification-response.dto"
export { NotificationDispatcherService } from "./infrastructure/services/notification-dispatcher.service"

export default notificationRouter
