import { NotFoundError } from "@/shared/domain/errors/not-found-error"
import { ForbiddenError } from "@/shared/domain/errors/forbidden-error"
import { BadRequestError } from "@/shared/domain/errors/bad-request-error"
import { ConflictError } from "@/shared/domain/errors/conflict-error"
import { BookingStatus } from "@/modules/booking/domain/entities/Booking"
import { IBookingRepository } from "@/modules/booking/domain/repositories/booking.repository"
import { IStationRatingSyncService } from "../interfaces/station-rating-sync.interface"
import { INotificationDispatcherService } from "@/modules/notification/notification.module"
import { Review } from "../../domain/entities/Review"
import { IReviewRepository } from "../../domain/repositories/review.repository.interface"
import { CreateReviewDTO, ReviewResponseDTO } from "../dtos/review.dto"
import { ICreateReviewUseCase } from "../interfaces/review-usecases.interface"
import { ReviewDTOMapper } from "../mappers/review-dto.mapper"

export class CreateReviewUseCase implements ICreateReviewUseCase {
  constructor(
    private readonly reviewRepository: IReviewRepository,
    private readonly bookingRepository: IBookingRepository,
    private readonly stationRatingSyncService?: IStationRatingSyncService,
    private readonly notificationDispatcher?: INotificationDispatcherService
  ) {}

  async execute(userId: string, input: CreateReviewDTO): Promise<ReviewResponseDTO> {
    const booking = await this.bookingRepository.findById(input.bookingId)
    if (!booking) {
      throw new NotFoundError("Booking not found")
    }

    if (booking.userId?.toString() !== userId.toString()) {
      throw new ForbiddenError("You can only review your own bookings")
    }

    if (booking.status !== BookingStatus.COMPLETED) {
      throw new BadRequestError("You can only submit a review after the booking is completed")
    }

    const existingReview = await this.reviewRepository.findByBookingId(input.bookingId)
    if (existingReview) {
      throw new ConflictError("A review has already been submitted for this booking")
    }

    const review = new Review({
      userId,
      ownerId: booking.ownerId,
      stationId: booking.stationId,
      bookingId: booking.id,
      rating: input.rating,
      comment: input.comment ?? "",
      updateCount: 0,
      createdAt: new Date(),
    })

    const createdReview = await this.reviewRepository.save(review)

    // Sync station aggregated rating via domain service
    if (this.stationRatingSyncService && booking.stationId) {
      await this.stationRatingSyncService.syncStationRating(booking.stationId)
    }

    // Notify station stakeholders (Owner and active Station Managers)
    if (this.notificationDispatcher && booking.stationId) {
      try {
        const title = `New ${input.rating}★ Review Received`
        const message = input.comment
          ? `A customer rated your station ${input.rating}/5: "${input.comment.slice(0, 80)}..."`
          : `A customer gave a ${input.rating}/5 star rating for booking #${booking.id.slice(-6)}.`

        await this.notificationDispatcher.dispatchToStationStakeholders({
          stationId: booking.stationId,
          notifyOwner: true,
          notifyManagers: true,
          defaultPayload: {
            type: "SYSTEM",
            title,
            message,
            data: {
              reviewId: createdReview.id,
              bookingId: booking.id,
              stationId: booking.stationId,
              rating: input.rating,
              url: `/owner/stations/${booking.stationId}/reviews`,
            },
            actionType: "NAVIGATE",
          },
        })
      } catch {
        // Non-blocking notification
      }
    }

    return ReviewDTOMapper.toDTO(createdReview)
  }
}
