import { io, Socket } from "socket.io-client"
import { SOCKET_EVENTS } from "@/shared/constants/socket.const"

const SOCKET_URL = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace("/api/v1", "").replace("/api", "")
  : "http://localhost:5000"

let socketInstance: Socket | null = null

interface RoomSubscriptionConfig {
  joinEvent: string
  leaveEvent: string
  idKey: "stationId" | "userId" | "bookingId"
  counts: Map<string, number>
}

const roomConfigs: Record<"station" | "user" | "booking", RoomSubscriptionConfig> = {
  station: {
    joinEvent: SOCKET_EVENTS.JOIN_STATION,
    leaveEvent: SOCKET_EVENTS.LEAVE_STATION,
    idKey: "stationId",
    counts: new Map(),
  },
  user: {
    joinEvent: SOCKET_EVENTS.JOIN_USER,
    leaveEvent: SOCKET_EVENTS.LEAVE_USER,
    idKey: "userId",
    counts: new Map(),
  },
  booking: {
    joinEvent: SOCKET_EVENTS.JOIN_BOOKING,
    leaveEvent: SOCKET_EVENTS.LEAVE_BOOKING,
    idKey: "bookingId",
    counts: new Map(),
  },
}

function rejoinActiveRooms(socket: Socket): void {
  for (const config of Object.values(roomConfigs)) {
    for (const id of config.counts.keys()) {
      socket.emit(config.joinEvent, { [config.idKey]: id })
    }
  }
}

export function getSocketClient(): Socket {
  if (!socketInstance) {
    socketInstance = io(SOCKET_URL, {
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
      withCredentials: true,
    })

    socketInstance.on("connect", () => {
      console.log("[Socket.IO] Real-time connection established:", socketInstance?.id)
      if (socketInstance) {
        rejoinActiveRooms(socketInstance)
      }
    })

    socketInstance.on("disconnect", (reason) => {
      console.log("[Socket.IO] Client disconnected:", reason)
    })
  }

  return socketInstance
}

function subscribeRoom(kind: keyof typeof roomConfigs, id: string): void {
  if (!id) return
  const config = roomConfigs[kind]
  const currentCount = config.counts.get(id) ?? 0
  config.counts.set(id, currentCount + 1)

  const socket = getSocketClient()
  if (currentCount === 0 && socket.connected) {
    socket.emit(config.joinEvent, { [config.idKey]: id })
  }
}

function unsubscribeRoom(kind: keyof typeof roomConfigs, id: string): void {
  if (!id) return
  const config = roomConfigs[kind]
  const currentCount = config.counts.get(id) ?? 0
  if (currentCount <= 1) {
    config.counts.delete(id)
    const socket = getSocketClient()
    if (socket.connected) {
      socket.emit(config.leaveEvent, { [config.idKey]: id })
    }
  } else {
    config.counts.set(id, currentCount - 1)
  }
}

export function subscribeToStation(stationId: string): void {
  subscribeRoom("station", stationId)
}

export function unsubscribeFromStation(stationId: string): void {
  unsubscribeRoom("station", stationId)
}

export function subscribeToUser(userId: string): void {
  subscribeRoom("user", userId)
}

export function unsubscribeFromUser(userId: string): void {
  unsubscribeRoom("user", userId)
}

export function subscribeToBooking(bookingId: string): void {
  subscribeRoom("booking", bookingId)
}

export function unsubscribeFromBooking(bookingId: string): void {
  unsubscribeRoom("booking", bookingId)
}
