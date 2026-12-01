export interface GeoCoordinates {
  latitude: number
  longitude: number
}

export interface RouteDistanceResult {
  distanceKm: number
  durationMinutes: number
}

export interface IRouteDistanceProvider {
  getDrivingMetrics(
    origin: GeoCoordinates,
    destinations: GeoCoordinates[]
  ): Promise<(RouteDistanceResult | null)[]>
}
