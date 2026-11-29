import { Response, NextFunction } from "express"
import { AuthenticatedRequest } from "./authenticate"
import { ForbiddenError } from "@/shared/domain/errors/forbidden-error"
import { UnauthorizedError } from "@/shared/domain/errors/unauthorized-error"
import type { RoleType } from "@/shared/constants/role.constants"

export const authorize = (...allowedRoles: RoleType[]) => {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required")
    }

    if (!allowedRoles.includes(req.user.role as RoleType)) {
      throw new ForbiddenError("Access denied - Insufficient permissions")
    }

    next()
  }
}
