import "dotenv/config"
import app from "./app"
import env from "./shared/config/env.config"
import connectDB from "./shared/infrastructure/database/mongodb/connection"
import logger from "./shared/config/logger.config"
import redis from "./shared/infrastructure/cache/redis.client"
import { startReservationCleanupJob } from "./shared/infrastructure/jobs/reservation-cleanup.job"
import { startNoShowCleanupJob } from "./shared/infrastructure/jobs/no-show-cleanup.job"
import { startProcessPendingSettlementsJob } from "./shared/infrastructure/jobs/process-pending-settlements.job"

import { createServer } from "http"
import { SocketServerService } from "./shared/infrastructure/websocket/socket-server.service"
import { initializeQdrant } from "./shared/infrastructure/database/qdrant/connect"

async function startServer() {
  try {
    await connectDB()

    await redis.ping()

    await initializeQdrant()

    startReservationCleanupJob()
    startNoShowCleanupJob()
    startProcessPendingSettlementsJob()

    const httpServer = createServer(app)
    SocketServerService.getInstance().init(httpServer)

    httpServer.listen(env.PORT, () => {
      logger.info(`Server running with Socket.IO at http://localhost:${env.PORT}`)
    })
  } catch (error) {
    logger.error({ error }, "Failed to start the server")
    process.exit(1)
  }
}

startServer()
