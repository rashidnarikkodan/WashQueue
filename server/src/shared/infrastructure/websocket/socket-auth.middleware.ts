import { Socket } from "socket.io"
import jwt from "jsonwebtoken"
import env from "@/shared/config/env.config"
import { AuthenticatedSocket } from "./socket.types"

export function extractAccessToken(socket: Socket): string {
  const authToken = socket.handshake.auth?.token
  if (typeof authToken === "string" && authToken) return authToken

  const authHeader = socket.handshake.headers?.authorization
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7)
  }

  const cookieHeader = socket.handshake.headers?.cookie
  if (!cookieHeader) return ""

  const match = cookieHeader.match(/(?:^|;\s*)accessToken=([^;]+)/)
  return match?.[1] ? decodeURIComponent(match[1]) : ""
}

export function authenticateSocket(socket: AuthenticatedSocket, next: (err?: Error) => void): void {
  const token = extractAccessToken(socket)
  if (token) {
    try {
      const decoded = jwt.verify(token, env.ACCESS_TOKEN_SECRET) as {
        userId?: string
        id?: string
        role?: string
      }
      const userId = decoded.userId || decoded.id
      if (userId) {
        socket.user = { userId, role: decoded.role }
      }
    } catch {
      // Allow unauthenticated sockets so guests can still view public station queues
    }
  }
  next()
}
