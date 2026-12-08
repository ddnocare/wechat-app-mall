import type { NextFunction, Request, Response } from 'express'
import { AppError } from '../errors.js'

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.status).json({ code: err.code, message: err.message, data: null, ...(err.details ? { details: err.details } : {}) })
    return
  }
  console.error(err)
  res.status(500).json({ code: 'E_INTERNAL', message: '服务器内部错误', data: null })
}
