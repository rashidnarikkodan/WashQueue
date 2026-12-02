import { Request, Response } from "express"
import {
  ICreateKnowledgeDocumentUseCase,
  IGetKnowledgeDocumentsUseCase,
  IGetKnowledgeDocumentUseCase,
  IUpdateKnowledgeDocumentUseCase,
  IDeleteKnowledgeDocumentUseCase,
  ISearchKnowledgeDocumentUseCase,
} from "../../application/interfaces/knowledge-document-usecases.interface"
import success from "@/shared/utils/success"
import { HTTP_STATUS } from "@/shared/constants/http.constants"
import {
  CreateKnowledgeDocumentDto,
  UpdateKnowledgeDocumentDto,
  GetKnowledgeDocumentsQuery,
} from "../../application/dto/knowledge-document.dto"
import { KnowledgeDocumentDTOMapper } from "../../application/mappers/knowledge-document-dto.mapper"

export class KnowledgeDocumentController {
  constructor(
    private readonly createUseCase: ICreateKnowledgeDocumentUseCase,
    private readonly getAllUseCase: IGetKnowledgeDocumentsUseCase,
    private readonly getByIdUseCase: IGetKnowledgeDocumentUseCase,
    private readonly updateUseCase: IUpdateKnowledgeDocumentUseCase,
    private readonly deleteUseCase: IDeleteKnowledgeDocumentUseCase,
    private readonly searchUseCase: ISearchKnowledgeDocumentUseCase
  ) {}

  create = async (req: Request, res: Response) => {
    const data = await this.createUseCase.execute(req.body as CreateKnowledgeDocumentDto)
    success(
      res,
      KnowledgeDocumentDTOMapper.toDTO(data),
      HTTP_STATUS.CREATED,
      "Knowledge document created successfully"
    )
  }

  getAll = async (req: Request, res: Response) => {
    const data = await this.getAllUseCase.execute(
      req.query as unknown as GetKnowledgeDocumentsQuery
    )
    success(
      res,
      {
        data: KnowledgeDocumentDTOMapper.toListDTO(data.data),
        total: data.total,
      },
      HTTP_STATUS.OK,
      "Knowledge documents retrieved successfully"
    )
  }

  getById = async (req: Request, res: Response) => {
    const documentId = req.params.documentId as string
    const data = await this.getByIdUseCase.execute(documentId)
    success(
      res,
      KnowledgeDocumentDTOMapper.toDTO(data),
      HTTP_STATUS.OK,
      "Knowledge document retrieved successfully"
    )
  }

  update = async (req: Request, res: Response) => {
    const documentId = req.params.documentId as string
    const data = await this.updateUseCase.execute(
      documentId,
      req.body as UpdateKnowledgeDocumentDto
    )
    success(
      res,
      KnowledgeDocumentDTOMapper.toDTO(data),
      HTTP_STATUS.OK,
      "Knowledge document updated successfully"
    )
  }

  delete = async (req: Request, res: Response) => {
    const documentId = req.params.documentId as string
    await this.deleteUseCase.execute(documentId)
    success(res, null, HTTP_STATUS.OK, "Knowledge document deleted successfully")
  }

  search = async (req: Request, res: Response) => {
    const data = await this.searchUseCase.execute(req.body)
    success(res, data, HTTP_STATUS.OK, "Knowledge documents searched successfully")
  }
}
