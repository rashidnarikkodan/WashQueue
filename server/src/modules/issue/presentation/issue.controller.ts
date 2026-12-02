import { Response } from "express"
import { AuthenticatedRequest } from "@/shared/infrastructure/http/middleware/authenticate"
import { HTTP_STATUS } from "@/shared/constants/http.constants"
import { ERROR_MESSAGES } from "@/shared/constants/error.constants"
import success from "@/shared/utils/success"
import { UnauthorizedError } from "@/shared/domain/errors/unauthorized-error"
import { AppError } from "@/shared/domain/errors/app-error"
import { IssueStatus } from "../domain/value-objects/issue-status.vo"
import { IssuePriority } from "../domain/value-objects/issue-priority.vo"
import {
  ICreateIssueUseCase,
  IGetIssueByIdUseCase,
  IGetCustomerIssuesUseCase,
  IGetStationIssuesUseCase,
  IGetAdminIssuesUseCase,
  IUpdateIssueStatusUseCase,
  IAssignIssueUseCase,
  IResolveIssueUseCase,
  IEscalateIssueUseCase,
  ICloseIssueUseCase,
} from "../application/interfaces/issue-usecases.interface"
import { IssueDTOMapper } from "../application/mappers/issue-dto.mapper"

interface IssueQueryParams {
  page?: number
  limit?: number
  status?: IssueStatus
  priority?: IssuePriority
  category?: string
  search?: string
  startDate?: Date
  endDate?: Date
  stationId?: string
  customerId?: string
}

export class IssueController {
  constructor(
    private readonly createIssueUseCase: ICreateIssueUseCase,
    private readonly getIssueByIdUseCase: IGetIssueByIdUseCase,
    private readonly getCustomerIssuesUseCase: IGetCustomerIssuesUseCase,
    private readonly getStationIssuesUseCase: IGetStationIssuesUseCase,
    private readonly getAdminIssuesUseCase: IGetAdminIssuesUseCase,
    private readonly updateIssueStatusUseCase: IUpdateIssueStatusUseCase,
    private readonly assignIssueUseCase: IAssignIssueUseCase,
    private readonly resolveIssueUseCase: IResolveIssueUseCase,
    private readonly escalateIssueUseCase: IEscalateIssueUseCase,
    private readonly closeIssueUseCase: ICloseIssueUseCase
  ) {}

  create = async (req: AuthenticatedRequest, res: Response) => {
    const customerId = req.user?.userId
    if (!customerId) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const result = await this.createIssueUseCase.execute({
      ...req.body,
      customerId,
    })

    success(res, IssueDTOMapper.toDTO(result), HTTP_STATUS.CREATED, "Issue reported successfully")
  }

  getMyIssues = async (req: AuthenticatedRequest, res: Response) => {
    const customerId = req.user?.userId
    if (!customerId) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const query = req.query as IssueQueryParams
    const result = await this.getCustomerIssuesUseCase.execute(customerId, {
      page: query.page ? Number(query.page) : undefined,
      limit: query.limit ? Number(query.limit) : undefined,
      status: query.status,
      priority: query.priority,
      category: query.category,
      search: query.search,
      startDate: query.startDate,
      endDate: query.endDate,
    })

    success(
      res,
      {
        issues: IssueDTOMapper.toListDTO(result.issues),
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
      HTTP_STATUS.OK,
      "Customer issues retrieved successfully"
    )
  }

  getStationIssues = async (req: AuthenticatedRequest, res: Response) => {
    const stationId = req.params.stationId as string
    if (!stationId) {
      throw new AppError("stationId is required", HTTP_STATUS.BAD_REQUEST)
    }

    const query = req.query as IssueQueryParams
    const result = await this.getStationIssuesUseCase.execute(stationId, {
      page: query.page ? Number(query.page) : undefined,
      limit: query.limit ? Number(query.limit) : undefined,
      status: query.status,
      priority: query.priority,
      category: query.category,
      search: query.search,
      startDate: query.startDate,
      endDate: query.endDate,
    })

    success(
      res,
      {
        issues: IssueDTOMapper.toListDTO(result.issues),
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
      HTTP_STATUS.OK,
      "Station issues retrieved successfully"
    )
  }

  getAdminIssues = async (req: AuthenticatedRequest, res: Response) => {
    const query = req.query as IssueQueryParams
    const result = await this.getAdminIssuesUseCase.execute({
      page: query.page ? Number(query.page) : undefined,
      limit: query.limit ? Number(query.limit) : undefined,
      status: query.status,
      priority: query.priority,
      category: query.category,
      search: query.search,
      stationId: query.stationId,
      customerId: query.customerId,
      startDate: query.startDate,
      endDate: query.endDate,
    })

    success(
      res,
      {
        issues: IssueDTOMapper.toListDTO(result.issues),
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
      HTTP_STATUS.OK,
      "Admin issues retrieved successfully"
    )
  }

  getById = async (req: AuthenticatedRequest, res: Response) => {
    const issueId = req.params.issueId as string
    const userId = req.user?.userId
    const role = req.user?.role
    if (!userId || !role) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const issue = await this.getIssueByIdUseCase.execute(issueId, userId, role)
    success(res, IssueDTOMapper.toDTO(issue), HTTP_STATUS.OK, "Issue retrieved successfully")
  }

  updateStatus = async (req: AuthenticatedRequest, res: Response) => {
    const issueId = req.params.issueId as string
    const actionBy = req.user?.userId
    if (!actionBy) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const result = await this.updateIssueStatusUseCase.execute({
      issueId,
      actionBy,
      ...req.body,
    })

    success(res, IssueDTOMapper.toDTO(result), HTTP_STATUS.OK, "Issue status updated successfully")
  }

  assign = async (req: AuthenticatedRequest, res: Response) => {
    const issueId = req.params.issueId as string
    const assignedBy = req.user?.userId
    if (!assignedBy) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const result = await this.assignIssueUseCase.execute({
      issueId,
      managerId: req.body.managerId,
      assignedBy,
    })

    success(res, IssueDTOMapper.toDTO(result), HTTP_STATUS.OK, "Manager assigned successfully")
  }

  escalate = async (req: AuthenticatedRequest, res: Response) => {
    const issueId = req.params.issueId as string
    const escalatedBy = req.user?.userId
    if (!escalatedBy) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const result = await this.escalateIssueUseCase.execute({
      issueId,
      reason: req.body.reason,
      escalatedBy,
    })

    success(res, IssueDTOMapper.toDTO(result), HTTP_STATUS.OK, "Issue escalated successfully")
  }

  resolve = async (req: AuthenticatedRequest, res: Response) => {
    const issueId = req.params.issueId as string
    const resolvedBy = req.user?.userId
    if (!resolvedBy) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const result = await this.resolveIssueUseCase.execute({
      issueId,
      resolutionType: req.body.resolutionType,
      resolutionNotes: req.body.resolutionNotes,
      compensationAmount: req.body.compensationAmount,
      resolvedBy,
    })

    success(res, IssueDTOMapper.toDTO(result), HTTP_STATUS.OK, "Issue resolved successfully")
  }

  close = async (req: AuthenticatedRequest, res: Response) => {
    const issueId = req.params.issueId as string
    const closedBy = req.user?.userId
    if (!closedBy) {
      throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED)
    }

    const result = await this.closeIssueUseCase.execute({
      issueId,
      closedBy,
      notes: req.body.notes,
    })

    success(res, IssueDTOMapper.toDTO(result), HTTP_STATUS.OK, "Issue closed successfully")
  }
}
