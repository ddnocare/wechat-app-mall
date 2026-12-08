import type { NextFunction, Request, Response } from 'express'
import multer from 'multer'
import { ZodError } from 'zod'
import { AppError } from '../errors.js'

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.status).json({
      code: err.code,
      message: err.message,
      data: null,
      ...(err.details ? { details: err.details } : {})
    })
    return
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      code: 'E_VALIDATION',
      message: '参数错误',
      data: null,
      details: { issues: err.issues }
    })
    return
  }

  if (err instanceof multer.MulterError) {
    res.status(400).json({
      code: 'E_UPLOAD_FAILED',
      message: err.code === 'LIMIT_FILE_SIZE' ? '图片不能超过 2MB' : '图片上传失败',
      data: null
    })
    return
  }

  const prismaCode = (err as { code?: string }).code
  if (prismaCode === 'P2002') {
    res.status(409).json({ code: 'E_DB_DUPLICATE', message: '数据已存在', data: null })
    return
  }
  if (prismaCode === 'P2025') {
    res.status(404).json({ code: 'E_NOT_FOUND', message: '数据不存在', data: null })
    return
  }

  const message = err instanceof Error ? err.message : String(err)
  console.error(JSON.stringify({
    level: 'error',
    timestamp: new Date().toISOString(),
    code: 'E_INTERNAL',
    message
  }))
  res.status(500).json({ code: 'E_INTERNAL', message: '服务器内部错误', data: null })
}
