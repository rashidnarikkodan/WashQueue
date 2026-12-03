import { Socket } from "socket.io"

export interface SocketUserPayload {
  userId: string
  role?: string
}

export type AuthenticatedSocket = Socket & { user?: SocketUserPayload }

export interface RoomSubscriptionRule {
  joinEvent: string
  leaveEvent: string
  idField: "userId" | "stationId" | "bookingId"
  roomPrefix: "user" | "station" | "booking"
}
