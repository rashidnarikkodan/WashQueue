import cron, { ScheduledTask } from "node-cron"
import logger from "@/shared/config/logger.config"
import { processPendingSettlementsUseCase } from "@/modules/settlement/settlement.module"

let task: ScheduledTask | null = null

// Schedule: Every 1 minute ("* * * * *") — processes pending owner settlements and triggers payouts.
export function startProcessPendingSettlementsJob(cronExpression: string = "* * * * *"): void {
  if (task) return

  logger.info(
    `[BackgroundJob] Starting pending settlements payout cron job with schedule: ${cronExpression}`
  )

  task = cron.schedule(cronExpression, async () => {
    try {
      await processPendingSettlementsUseCase.execute()
    } catch (error) {
      logger.error({ error }, "[BackgroundJob] Error during pending settlements payout job")
    }
  })
}

export function stopProcessPendingSettlementsJob(): void {
  if (task) {
    task.stop()
    task = null
    logger.info("[BackgroundJob] Pending settlements payout job stopped.")
  }
}
