import { NotFoundError } from "@/shared/domain/errors/not-found-error"
import { IStationRepository } from "../../domain/repositories/station.repository"
import { IStationPricingRepository } from "../../domain/repositories/station-pricing.repository"
import { IExtraServiceRepository } from "../../domain/repositories/extra-service.repository"
import { StationDetailResponseDto } from "../dtos/get-station.dto"
import { IGetStationUseCase } from "../interfaces/station-usecases.interface"
import { StationDTOMapper } from "../mappers/station-dto.mapper"
import { StationRedisHydrationService } from "../../infrastructure/services/station-redis-hydration.service"

export class GetStationUseCase implements IGetStationUseCase {
  constructor(
    private readonly stationRepository: IStationRepository,
    private readonly stationPricingRepository: IStationPricingRepository,
    private readonly extraServiceRepository: IExtraServiceRepository
  ) {}

  async execute(stationId: string): Promise<StationDetailResponseDto> {
    const station = await this.stationRepository.findById(stationId)
    if (!station) {
      throw new NotFoundError("Station not found")
    }

    const [pricing, extraServices, liveStateMap] = await Promise.all([
      this.stationPricingRepository.findByStationId(stationId),
      this.extraServiceRepository.findByStationId(stationId),
      StationRedisHydrationService.hydrateLiveStates([station]),
    ])

    const liveState = liveStateMap.get(station.id)

    return StationDTOMapper.toDetailDTO(station, pricing, extraServices, liveState)
  }
}
