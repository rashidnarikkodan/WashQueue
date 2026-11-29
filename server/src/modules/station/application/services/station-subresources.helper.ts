import { randomUUID } from "node:crypto"
import { SlotConfig } from "../../domain/entities/SlotConfig"
import { SlotConfiguration } from "../../domain/entities/Station"
import { ISlotConfigRepository } from "../../domain/repositories/slot-config.repository"
import { IStationPricingRepository } from "../../domain/repositories/station-pricing.repository"
import { IExtraServiceRepository } from "../../domain/repositories/extra-service.repository"
import { ExtraServiceInput, PricingEntryInput } from "../dtos/update-station.dto"
import { INotificationDispatcherService } from "@/modules/notification/notification.module"

const slugify = (text: string): string =>
  text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/[^\w-]+/g, "")
    .replace(/--+/g, "-")
    .replace(/^-+|-+$/g, "")

export async function upsertStationSlotConfig(
  slotConfigRepository: ISlotConfigRepository,
  stationId: string,
  slotConfig: SlotConfiguration
): Promise<void> {
  const existingConfig = await slotConfigRepository.findByStationId(stationId)
  const now = new Date()
  const configToSave = new SlotConfig({
    id: existingConfig?.id || randomUUID(),
    stationId,
    bays: slotConfig.bays,
    windowDurationMins: slotConfig.windowDurationMins,
    capacityPerWindow: slotConfig.capacityPerWindow,
    walkInReservedSlots: slotConfig.walkInReservedSlots,
    maxAdvanceBookingDays: slotConfig.maxAdvanceBookingDays,
    allowWalkIns: slotConfig.allowWalkIns,
    createdAt: existingConfig?.createdAt || now,
    updatedAt: now,
  })
  await slotConfigRepository.save(configToSave)
}

export async function upsertStationPricing(
  stationPricingRepository: IStationPricingRepository,
  stationId: string,
  pricing: PricingEntryInput[],
  session?: unknown
): Promise<void> {
  for (const priceEntry of pricing) {
    await stationPricingRepository.upsertByStationAndClass(
      stationId,
      priceEntry.vehicleClassId,
      {
        halfWashPrice: priceEntry.halfWashPrice,
        fullWashPrice: priceEntry.fullWashPrice,
        isActive: priceEntry.isActive,
      },
      session
    )
  }
}

export async function syncStationExtraServices(
  extraServiceRepository: IExtraServiceRepository,
  stationId: string,
  extraServices: ExtraServiceInput[],
  session?: unknown
): Promise<void> {
  const existingExtraServices = await extraServiceRepository.findByStationId(stationId, session)
  const activeServices = extraServices.filter((s) => !s.isDeleted)

  const seenSlugs = new Set<string>()
  for (const serviceInput of activeServices) {
    let slugVal = serviceInput.slug || slugify(serviceInput.name)
    if (seenSlugs.has(slugVal)) {
      slugVal = `${slugVal}-${seenSlugs.size + 1}`
      serviceInput.slug = slugVal
    }
    seenSlugs.add(slugVal)
  }

  const processedIds = new Set<string>()

  for (const serviceInput of extraServices) {
    const generatedSlug = serviceInput.slug || slugify(serviceInput.name)
    const nameKey = serviceInput.name.toLowerCase().trim()
    const existing = serviceInput.id
      ? existingExtraServices.find((e) => e.id === serviceInput.id)
      : existingExtraServices.find(
          (e) =>
            !processedIds.has(e.id) &&
            (e.getProps().slug === generatedSlug ||
              e.getProps().name.toLowerCase().trim() === nameKey)
        )

    if (serviceInput.isDeleted) {
      if (existing) {
        processedIds.add(existing.id)
        await extraServiceRepository.delete(existing.id, session)
      }
      continue
    }

    if (existing) {
      processedIds.add(existing.id)
      await extraServiceRepository.update(
        existing.id,
        {
          name: serviceInput.name,
          slug: generatedSlug,
          description: serviceInput.description,
          pricing: serviceInput.pricing,
          isActive: serviceInput.isActive,
        },
        session
      )
    } else {
      const created = await extraServiceRepository.save(
        {
          stationId,
          name: serviceInput.name,
          slug: generatedSlug,
          description: serviceInput.description,
          pricing: serviceInput.pricing,
          isActive: serviceInput.isActive,
        },
        session
      )
      if (created?.id) {
        processedIds.add(created.id)
      }
    }
  }

  for (const existing of existingExtraServices) {
    if (!processedIds.has(existing.id)) {
      await extraServiceRepository.delete(existing.id, session)
    }
  }
}

export async function dispatchStationSubmissionNotifications(
  notificationDispatcher: INotificationDispatcherService | undefined,
  params: { userId: string; ownerId: string; stationId: string; stationName: string }
): Promise<void> {
  if (!notificationDispatcher) return
  try {
    await notificationDispatcher.dispatch({
      recipientId: params.userId,
      type: "SYSTEM",
      title: "Station Submitted for Verification",
      message: `Your station '${params.stationName}' has been submitted for admin review.`,
      data: {
        stationId: params.stationId,
        stationName: params.stationName,
        url: "/owner/stations",
      },
      actionType: "NAVIGATE",
    })

    await notificationDispatcher.dispatchToAdmins({
      type: "SYSTEM",
      title: "New Station Awaiting Approval",
      message: `Station '${params.stationName}' was submitted for review.`,
      data: {
        stationId: params.stationId,
        stationName: params.stationName,
        ownerId: params.ownerId,
        url: "/admin/stations",
      },
      actionType: "NAVIGATE",
    })
  } catch {
    // Non-blocking notification dispatch
  }
}
