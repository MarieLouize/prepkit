import type { NextFunction, Request, Response } from 'express'
import { randomUUID } from 'node:crypto'

export interface RequestWithId extends Request {
  requestId?: string
}

export function requestIdMiddleware(req: RequestWithId, res: Response, next: NextFunction): void {
  const incoming = req.header('x-request-id')
  const safeIncoming = incoming && /^[a-zA-Z0-9._-]{1,80}$/.test(incoming) ? incoming : null
  const requestId = safeIncoming ?? randomUUID()
  req.requestId = requestId
  res.setHeader('x-request-id', requestId)
  next()
}

export function getRequestId(req: Request): string | undefined {
  return (req as RequestWithId).requestId
}
