import { NotFoundError } from "@/shared/domain/errors/not-found-error"
import { IStationRepository } from "../../domain/repositories/station.repository"
import { IStationPricingRepository } from "../../domain/repositories/station-pricing.repository"
import { IExtraServiceRepository } from "../../domain/repositories/extra-service.repository"
import {
  GeoCoordinates,
  IRouteDistanceProvider,
} from "../../domain/services/route-distance-provider.interface"
import { StationDetailResponseDto } from "../dtos/get-station.dto"
import { IGetStationUseCase } from "../interfaces/station-usecases.interface"
import { StationDTOMapper } from "../mappers/station-dto.mapper"
import { StationRedisHydrationService } from "../../infrastructure/services/station-redis-hydration.service"

export class GetStationUseCase implements IGetStationUseCase {
  constructor(
    private readonly stationRepository: IStationRepository,
    private readonly stationPricingRepository: IStationPricingRepository,
    private readonly extraServiceRepository: IExtraServiceRepository,
    private readonly routeDistanceProvider?: IRouteDistanceProvider
  ) {}

  async execute(stationId: string, origin?: GeoCoordinates): Promise<StationDetailResponseDto> {
    const station = await this.stationRepository.findById(stationId)
    if (!station) {
      throw new NotFoundError("Station not found")
    }

    const [pricing, extraServices, liveStateMap, drivingMetrics] = await Promise.all([
      this.stationPricingRepository.findByStationId(stationId),
      this.extraServiceRepository.findByStationId(stationId),
      StationRedisHydrationService.hydrateLiveStates([station]),
      origin && this.routeDistanceProvider
        ? this.routeDistanceProvider.getDrivingMetrics(origin, [station.location])
        : Promise.resolve([null]),
    ])

    const driving = drivingMetrics[0]
    if (driving) {
      station.setTravelMetrics(driving.distanceKm, driving.durationMinutes)
    }

    const liveState = liveStateMap.get(station.id)

    return StationDTOMapper.toDetailDTO(station, pricing, extraServices, liveState)
  }
}
