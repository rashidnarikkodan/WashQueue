import env from "@/shared/config/env.config"
import Redis from "ioredis"
import logger from "@/shared/config/logger.config"

const redis = new Redis({
  host: env.REDIS_HOST,
  port: env.REDIS_PORT,
})

redis.on("connect", () => {
  logger.info("Redis connected successfully")
})
redis.on("error", (error) => {
  logger.error({ error }, "Error connecting to Redis")
})

export default redis
