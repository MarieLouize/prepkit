import {
  Catch,
  HttpException,
  HttpStatus,
  type ArgumentsHost,
  type ExceptionFilter,
} from '@nestjs/common'
import type { Request, Response } from 'express'
import { getRequestId } from './request-id.middleware'
import { isRecord } from './validation'

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp()
    const req = ctx.getRequest<Request>()
    const res = ctx.getResponse<Response>()
    const requestId = getRequestId(req)
    const status = exception instanceof HttpException ? exception.getStatus() : HttpStatus.INTERNAL_SERVER_ERROR
    let code: string | undefined
    let message = 'Internal server error'
    const extra: Record<string, unknown> = {}

    if (exception instanceof HttpException) {
      const response = exception.getResponse()
      if (typeof response === 'string') {
        message = response
      } else if (isRecord(response)) {
        const rawMessage = response.message
        message = Array.isArray(rawMessage)
          ? rawMessage.map((item) => String(item)).join(', ')
          : typeof rawMessage === 'string'
            ? rawMessage
            : exception.message
        if (typeof response.code === 'string') code = response.code
        for (const [key, value] of Object.entries(response)) {
          if (key === 'statusCode' || key === 'message' || key === 'code') continue
          extra[key] = value
        }
      } else {
        message = exception.message
      }
    } else {
      const error = exception instanceof Error ? exception : new Error(String(exception))
      process.stderr.write(`${JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'error',
        type: 'unhandled_error',
        requestId,
        method: req.method,
        path: req.originalUrl,
        message: error.message,
        stack: error.stack,
      })}\n`)
    }

    if (status >= 500 && exception instanceof HttpException) {
      process.stderr.write(`${JSON.stringify({
        timestamp: new Date().toISOString(),
        level: 'error',
        type: 'http_error',
        requestId,
        method: req.method,
        path: req.originalUrl,
        statusCode: status,
        message,
      })}\n`)
    }

    res.status(status).json({
      statusCode: status,
      ...(code ? { code } : {}),
      message,
      ...extra,
      requestId,
      path: req.originalUrl,
      timestamp: new Date().toISOString(),
    })
  }
}
