import { AppError } from "@/shared/domain/errors/app-error"
import { HTTP_STATUS } from "@/shared/constants/http.constants"
import { INotificationRepository } from "../../domain/repositories/notification.repository.interface"
import { NotificationResponseDto } from "../dtos/notification-response.dto"
import { IGetNotificationByIdUseCase } from "../interfaces/notification-usecases.interface"

import { NotificationDTOMapper } from "../mappers/notification-dto.mapper"

export class GetNotificationByIdUseCase implements IGetNotificationByIdUseCase {
  constructor(private readonly notificationRepository: INotificationRepository) {}

  async execute(id: string, recipientId: string): Promise<NotificationResponseDto> {
    const notification = await this.notificationRepository.findById(id)

    if (!notification || notification.recipientId !== recipientId || notification.isDeleted) {
      throw new AppError("Notification not found", HTTP_STATUS.NOT_FOUND)
    }

    return NotificationDTOMapper.toDTO(notification)
  }
}
