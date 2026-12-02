import { Router } from "express"
import { KnowledgeDocumentController } from "../controllers/knowledge-document.controller"
import asyncHandler from "@/shared/utils/async-handler"
import { authenticate } from "@/shared/infrastructure/http/middleware/authenticate"

export const createKnowledgeDocumentRoutes = (controller: KnowledgeDocumentController): Router => {
  const router = Router()

  router.use(authenticate)
  router.post("/search", asyncHandler(controller.search))
  router.post("/", asyncHandler(controller.create))
  router.get("/", asyncHandler(controller.getAll))
  router.get("/:documentId", asyncHandler(controller.getById))
  router.put("/:documentId", asyncHandler(controller.update))
  router.delete("/:documentId", asyncHandler(controller.delete))

  return router
}
