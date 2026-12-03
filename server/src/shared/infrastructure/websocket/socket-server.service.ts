import { Server as HttpServer } from "http"
import { Server as SocketIOServer } from "socket.io"
import env from "@/shared/config/env.config"
import logger from "@/shared/config/logger.config"
import { SOCKET_EVENTS } from "@/shared/constants/socket-events.constants"
import { authenticateSocket } from "./socket-auth.middleware"
import { AuthenticatedSocket, RoomSubscriptionRule, SocketUserPayload } from "./socket.types"

export type { SocketUserPayload }

const ROOM_SUBSCRIPTIONS: readonly RoomSubscriptionRule[] = [
  {
    joinEvent: SOCKET_EVENTS.JOIN_USER,
    leaveEvent: SOCKET_EVENTS.LEAVE_USER,
    idField: "userId",
    roomPrefix: "user",
  },
  {
    joinEvent: SOCKET_EVENTS.JOIN_STATION,
    leaveEvent: SOCKET_EVENTS.LEAVE_STATION,
    idField: "stationId",
    roomPrefix: "station",
  },
  {
    joinEvent: SOCKET_EVENTS.JOIN_BOOKING,
    leaveEvent: SOCKET_EVENTS.LEAVE_BOOKING,
    idField: "bookingId",
    roomPrefix: "booking",
  },
]

function registerRoomHandlers(socket: AuthenticatedSocket): void {
  if (socket.user?.userId) {
    socket.join(`user:${socket.user.userId}`)
  }

  for (const rule of ROOM_SUBSCRIPTIONS) {
    socket.on(rule.joinEvent, (data: Record<string, unknown>) => {
      const id = data?.[rule.idField]
      if (typeof id === "string" && id) {
        socket.join(`${rule.roomPrefix}:${id}`)
      }
    })

    socket.on(rule.leaveEvent, (data: Record<string, unknown>) => {
      const id = data?.[rule.idField]
      if (typeof id === "string" && id) {
        socket.leave(`${rule.roomPrefix}:${id}`)
      }
    })
  }
}

/**
 * Manages the single Socket.IO server instance attached to the HTTP server
 * and exposes room-scoped event emitters for application services.
 */
export class SocketServerService {
  private static instance: SocketServerService
  private io: SocketIOServer | null = null

  private constructor() {}

  public static getInstance(): SocketServerService {
    if (!SocketServerService.instance) {
      SocketServerService.instance = new SocketServerService()
    }
    return SocketServerService.instance
  }

  public init(httpServer: HttpServer): SocketIOServer {
    this.io = new SocketIOServer(httpServer, {
      cors: {
        origin: env.CLIENT_URL,
        methods: ["GET", "POST"],
        credentials: true,
      },
      pingTimeout: 30000,
      pingInterval: 10000,
    })

    this.io.use(authenticateSocket)

    this.io.on("connection", (socket: AuthenticatedSocket) => {
      logger.info({ socketId: socket.id, userId: socket.user?.userId }, "[SocketIO] Connected")
      registerRoomHandlers(socket)

      socket.on("disconnect", (reason) => {
        logger.info({ socketId: socket.id, reason }, "[SocketIO] Disconnected")
      })
    })

    logger.info("[SocketIO] Real-time Socket.IO server initialized")
    return this.io
  }

  public getIO(): SocketIOServer | null {
    return this.io
  }

  private emitToRoom(room: string, event: string, payload: unknown): void {
    if (!this.io) return
    this.io.to(room).emit(event, payload)
    logger.debug({ room, event }, "[SocketIO] Emitted event")
  }

  public emitToStation(stationId: string, event: string, payload: unknown): void {
    if (stationId) this.emitToRoom(`station:${stationId}`, event, payload)
  }

  public emitToUser(userId: string, event: string, payload: unknown): void {
    if (userId) this.emitToRoom(`user:${userId}`, event, payload)
  }

  public emitToBooking(bookingId: string, event: string, payload: unknown): void {
    if (bookingId) this.emitToRoom(`booking:${bookingId}`, event, payload)
  }
}
