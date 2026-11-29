import { AppError } from "@/shared/domain/errors/app-error"
import { HTTP_STATUS } from "@/shared/constants/http.constants"
import { INotificationRepository } from "../../domain/repositories/notification.repository.interface"
import { NotificationResponseDto } from "../dtos/notification-response.dto"
import { IMarkNotificationAsReadUseCase } from "../interfaces/notification-usecases.interface"

export class MarkNotificationAsReadUseCase implements IMarkNotificationAsReadUseCase {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  async execute(id: string, recipientId: string): Promise<NotificationResponseDto> {
    const updated = await this.notificationRepository.markAsRead(id, recipientId)

    if (!updated) {
      throw new AppError("Notification not found", HTTP_STATUS.NOT_FOUND)
    }

    return updated.data
  }
}
