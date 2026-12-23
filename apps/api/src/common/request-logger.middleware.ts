import type { NextFunction, Request, Response } from 'express'
import { getRequestId } from './request-id.middleware'

export function requestLoggerMiddleware(req: Request, res: Response, next: NextFunction): void {
  const started = process.hrtime.bigint()
  res.on('finish', () => {
    const durationMs = Number(process.hrtime.bigint() - started) / 1_000_000
    const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info'
    const line = {
      timestamp: new Date().toISOString(),
      level,
      type: 'http_request',
      requestId: getRequestId(req),
      method: req.method,
      path: req.originalUrl,
      statusCode: res.statusCode,
      durationMs: Math.round(durationMs * 100) / 100,
    }
    process.stdout.write(`${JSON.stringify(line)}\n`)
  })
  next()
}
