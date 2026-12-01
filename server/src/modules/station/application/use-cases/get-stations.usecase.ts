import { Station } from "../../domain/entities/Station"
import { IStationRepository } from "../../domain/repositories/station.repository"
import { IRouteDistanceProvider } from "../../domain/services/route-distance-provider.interface"
import { IGetStationsUseCase } from "../interfaces/station-usecases.interface"
import { GetStationsQuery, StationStatusCounts } from "../dtos/get-stations.dto"
import { IUserRepository } from "@/modules/user/domain/repositories/user.repository"

export class GetStationsUseCase implements IGetStationsUseCase {
  constructor(
    private readonly stationRepository: IStationRepository,
    private readonly userRepository?: IUserRepository,
    private readonly routeDistanceProvider?: IRouteDistanceProvider
  ) {}

  async execute(
    query: GetStationsQuery = {},
    userId?: string
  ): Promise<{ stations: Station[]; total: number; statusCounts?: StationStatusCounts }> {
    const result = await this.stationRepository.findAll(query)

    let userBookmarks: Set<string> = new Set()

    if (userId && this.userRepository) {
      const user = await this.userRepository.findById(userId)
      if (user && Array.isArray(user.bookmarks)) {
        userBookmarks = new Set(user.bookmarks)
      }
    }

    result.stations.forEach((station) => {
      station.setFavorite(userBookmarks.has(station.id))
    })

    if (
      this.routeDistanceProvider &&
      result.stations.length > 0 &&
      typeof query.latitude === "number" &&
      typeof query.longitude === "number" &&
      Number.isFinite(query.latitude) &&
      Number.isFinite(query.longitude) &&
      (query.latitude !== 0 || query.longitude !== 0)
    ) {
      const origin = { latitude: query.latitude, longitude: query.longitude }
      const metrics = await this.routeDistanceProvider.getDrivingMetrics(
        origin,
        result.stations.map((station) => station.location)
      )

      result.stations.forEach((station, idx) => {
        const driving = metrics[idx]
        if (driving) {
          station.setTravelMetrics(driving.distanceKm, driving.durationMinutes)
        }
      })
    }

    return result
  }
}
