import { Request, Response, NextFunction } from "express"
import { NotFoundError } from "@/shared/domain/errors/not-found-error"

const notFoundMiddleware = (req: Request, _res: Response, next: NextFunction) => {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`))
}

export default notFoundMiddleware
