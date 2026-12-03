import redis from "@/shared/infrastructure/cache/redis.client"
import { Station } from "../../domain/entities/Station"
import { StationLiveState } from "../../domain/types/station.types"

export class StationRedisHydrationService {
  static async hydrateLiveStates(stations: Station[]): Promise<Map<string, StationLiveState>> {
    const resultMap = new Map<string, StationLiveState>()
    if (stations.length === 0) return resultMap

    try {
      const pipeline = redis.pipeline()
      for (const station of stations) {
        pipeline.hgetall(`queue:station:${station.id}:meta`)
      }
      const rawResults = await pipeline.exec()

      stations.forEach((station, index) => {
        const entry = rawResults?.[index]
        const meta =
          entry && !entry[0] ? (entry[1] as Record<string, string> | undefined) : undefined
        const parsedDepth = meta?.queueDepth ? Number.parseInt(meta.queueDepth, 10) : 0
        const queueDepth = Number.isFinite(parsedDepth) && parsedDepth > 0 ? parsedDepth : 0

        const props = station.getProps()
        const bays = Math.max(1, props.slotConfig?.bays || 1)
        const duration = Math.max(15, props.slotConfig?.windowDurationMins || 30)
        const estimatedWaitMins = Math.round((queueDepth * duration) / bays)

        resultMap.set(station.id, {
          queueDepth,
          estimatedWaitMins,
          isOpen: this.checkIsOpen(station),
        })
      })
    } catch {
      stations.forEach((station) => {
        resultMap.set(station.id, {
          queueDepth: 0,
          estimatedWaitMins: 0,
          isOpen: this.checkIsOpen(station),
        })
      })
    }

    return resultMap
  }

  static checkIsOpen(station: Station): boolean {
    const props = station.getProps()
    if (!props.isActive || props.status !== "ACTIVE") return false

    const hours = props.operatingHours
    if (!hours || hours.length === 0) return true

    const now = new Date()
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]
    const todayName = days[now.getDay()] || "Sunday"

    const todayConfig = hours.find((h) => h.day.toLowerCase() === todayName.toLowerCase())

    if (!todayConfig || todayConfig.isClosed) return false

    if (!todayConfig.open || !todayConfig.close) return true

    const currentMins = now.getHours() * 60 + now.getMinutes()
    const [openH, openM] = todayConfig.open.split(":").map(Number)
    const [closeH, closeM] = todayConfig.close.split(":").map(Number)

    const openMins = (openH || 0) * 60 + (openM || 0)
    const closeMins = (closeH || 0) * 60 + (closeM || 0)

    return currentMins >= openMins && currentMins <= closeMins
  }
}
