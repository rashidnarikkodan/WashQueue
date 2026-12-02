import { Router } from "express"
import { createKnowledgeDocumentRoutes } from "./presentation/routers/knowledge-document.routes"
import { KnowledgeDocumentController } from "./presentation/controllers/knowledge-document.controller"
import { KnowledgeDocumentRepository } from "./infrastructure/repositories/knowledge-document.mongo.repository"
import { CreateKnowledgeDocumentUseCase } from "./application/usecases/knowledge-document/create-knowledge-document.use-case"
import { GetKnowledgeDocumentsUseCase } from "./application/usecases/knowledge-document/get-knowledge-documents.use-case"
import { GetKnowledgeDocumentUseCase } from "./application/usecases/knowledge-document/get-knowledge-document.use-case"
import { UpdateKnowledgeDocumentUseCase } from "./application/usecases/knowledge-document/update-knowledge-document.use-case"
import { DeleteKnowledgeDocumentUseCase } from "./application/usecases/knowledge-document/delete-knowledge-document.use-case"
import { IndexKnowledgeDocumentUseCase } from "./application/usecases/indexing/index-knowledge-document.usecases"
import { LangChainChunker } from "./infrastructure/services/chunker.service"
import { LocalEmbeddingModel } from "./infrastructure/services/embedding.service"
import { QdrantVectorStore } from "./infrastructure/vector/qdrant.store"
import { SearchKnowledgeDocumentUseCase } from "./application/usecases/search/search-knowledge-document.usecase"
import { createChatRoutes } from "./presentation/routers/chat.routes"
import { ChatController } from "./presentation/controllers/chat.controller"
import { AskKnowledgeUseCase } from "./application/usecases/chat/ask-knowledge.usecase"
import { authenticate } from "@/shared/infrastructure/http/middleware/authenticate"
import { GeminiProvider } from "./infrastructure/llm/gemini.llm"

const aiRouter = Router()

aiRouter.use(authenticate)

// Orchestration
const knowledgeDocumentRepository = new KnowledgeDocumentRepository()

const chunker = new LangChainChunker()
const embeddingModel = new LocalEmbeddingModel()
const vectorStore = new QdrantVectorStore()
const llmProvider = new GeminiProvider()

const indexKnowledgeDocumentUseCase = new IndexKnowledgeDocumentUseCase(
  chunker,
  embeddingModel,
  knowledgeDocumentRepository,
  vectorStore
)

const createKnowledgeDocumentUseCase = new CreateKnowledgeDocumentUseCase(
  knowledgeDocumentRepository,
  indexKnowledgeDocumentUseCase
)

const getKnowledgeDocumentsUseCase = new GetKnowledgeDocumentsUseCase(knowledgeDocumentRepository)

const getKnowledgeDocumentUseCase = new GetKnowledgeDocumentUseCase(knowledgeDocumentRepository)

const updateKnowledgeDocumentUseCase = new UpdateKnowledgeDocumentUseCase(
  knowledgeDocumentRepository,
  indexKnowledgeDocumentUseCase
)

const deleteKnowledgeDocumentUseCase = new DeleteKnowledgeDocumentUseCase(
  knowledgeDocumentRepository,
  vectorStore
)

const searchKnowledgeDocumentUseCase = new SearchKnowledgeDocumentUseCase(
  embeddingModel,
  vectorStore
)

const knowledgeDocumentController = new KnowledgeDocumentController(
  createKnowledgeDocumentUseCase,
  getKnowledgeDocumentsUseCase,
  getKnowledgeDocumentUseCase,
  updateKnowledgeDocumentUseCase,
  deleteKnowledgeDocumentUseCase,
  searchKnowledgeDocumentUseCase
)

const chatController = new ChatController(
  new AskKnowledgeUseCase(llmProvider, searchKnowledgeDocumentUseCase)
)

aiRouter.use("/knowledge-documents", createKnowledgeDocumentRoutes(knowledgeDocumentController))
aiRouter.use("/chat", createChatRoutes(chatController))

export default aiRouter
