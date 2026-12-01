import {
  GeoCoordinates,
  IRouteDistanceProvider,
  RouteDistanceResult,
} from "../../domain/services/route-distance-provider.interface"

const MAX_DESTINATIONS_PER_MATRIX_CALL = 24

function isValidCoordinate(coord: GeoCoordinates): boolean {
  return (
    Number.isFinite(coord.latitude) &&
    Number.isFinite(coord.longitude) &&
    (coord.latitude !== 0 || coord.longitude !== 0)
  )
}

export class MapboxMatrixService implements IRouteDistanceProvider {
  constructor(private readonly accessToken: string | undefined = process.env.MAPBOX_ACCESS_TOKEN) {}

  async getDrivingMetrics(
    origin: GeoCoordinates,
    destinations: GeoCoordinates[]
  ): Promise<(RouteDistanceResult | null)[]> {
    const results: (RouteDistanceResult | null)[] = destinations.map(() => null)

    if (!this.accessToken || !isValidCoordinate(origin) || destinations.length === 0) {
      return results
    }

    const validEntries = destinations
      .map((coord, index) => ({ coord, index }))
      .filter((entry) => isValidCoordinate(entry.coord))

    for (let i = 0; i < validEntries.length; i += MAX_DESTINATIONS_PER_MATRIX_CALL) {
      const batch = validEntries.slice(i, i + MAX_DESTINATIONS_PER_MATRIX_CALL)
      const batchResults = await this.fetchMatrixBatch(
        origin,
        batch.map((entry) => entry.coord)
      )

      batch.forEach((entry, batchIdx) => {
        results[entry.index] = batchResults[batchIdx] ?? null
      })
    }

    return results
  }

  private async fetchMatrixBatch(
    origin: GeoCoordinates,
    destinations: GeoCoordinates[]
  ): Promise<(RouteDistanceResult | null)[]> {
    const empty: (RouteDistanceResult | null)[] = destinations.map(() => null)
    if (!this.accessToken || destinations.length === 0) return empty

    try {
      const coordinates = [origin, ...destinations]
        .map((c) => `${c.longitude},${c.latitude}`)
        .join(";")

      const url = new URL(
        `https://api.mapbox.com/directions-matrix/v1/mapbox/driving/${coordinates}`
      )
      url.searchParams.set("sources", "0")
      url.searchParams.set("annotations", "distance,duration")
      url.searchParams.set("access_token", this.accessToken)

      const response = await fetch(url, {
        signal: AbortSignal.timeout(5000),
      })

      if (!response.ok) return empty

      const data = (await response.json()) as {
        code?: string
        distances?: Array<Array<number | null>>
        durations?: Array<Array<number | null>>
      }

      if (data.code !== "Ok") return empty

      const distancesRow = data.distances?.[0]
      const durationsRow = data.durations?.[0]
      if (!distancesRow || !durationsRow) return empty

      // Index 0 is origin->origin; destination i corresponds to column i + 1
      return destinations.map((_, idx) => {
        const distMeters = distancesRow[idx + 1]
        const durSeconds = durationsRow[idx + 1]
        if (typeof distMeters !== "number" || typeof durSeconds !== "number") {
          return null
        }
        return {
          distanceKm: Number((distMeters / 1000).toFixed(2)),
          durationMinutes: Math.ceil(durSeconds / 60),
        }
      })
    } catch {
      return empty
    }
  }
}
