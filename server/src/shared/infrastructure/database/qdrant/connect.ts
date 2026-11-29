import env from "@/shared/config/env.config"
import logger from "@/shared/config/logger.config"
import { QdrantClient } from "@qdrant/js-client-rest"

export const qdrant = new QdrantClient({ url: env.QDRANT_URL, apiKey: env.QDRANT_API_KEY })

import { VECTOR_COLLECTIONS } from "@/shared/constants/vector-collections.constants"

export async function initializeQdrant() {
  const collectionName = VECTOR_COLLECTIONS.KNOWLEDGE_DOCUMENT
  try {
    const collectionInfo = await qdrant.collectionExists(collectionName)
    if (!collectionInfo.exists) {
      await qdrant.createCollection(collectionName, {
        vectors: {
          size: 768,
          distance: "Cosine",
        },
      })
      logger.info("Qdrant DB Initialized")
    } else {
      logger.info("Qdrant DB Already Initialized")
    }
  } catch (error) {
    logger.error(
      { error, qdrantUrl: env.QDRANT_URL, collectionName },
      "Error initializing Qdrant DB"
    )
    throw error
  }
}
