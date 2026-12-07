import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { loadConfig } from '../config.js'
import { AppError } from '../errors.js'

export interface TokenPayload {
  sub: number
  role: 'ADMIN' | 'USER'
}

declare global {
  namespace Express {
    interface Request {
      user?: TokenPayload
    }
  }
}

export function signToken(payload: TokenPayload, expiresIn: string): string {
  return jwt.sign(payload, loadConfig().jwtSecret, { expiresIn: expiresIn as jwt.SignOptions['expiresIn'] })
}

export function verifyToken(token: string): TokenPayload {
  try {
    return jwt.verify(token, loadConfig().jwtSecret) as unknown as TokenPayload
  } catch {
    throw new AppError('E_TOKEN_EXPIRED', '登录已过期，请重新登录', 401)
  }
}

function getToken(req: Request): string {
  const header = req.header('Authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) throw new AppError('E_UNAUTHORIZED', '请先登录', 401)
  return token
}

export function requireAuth(req: Request & { user?: TokenPayload }, _res: Response, next: NextFunction): void {
  req.user = verifyToken(getToken(req))
  next()
}

export function requireAdmin(req: Request & { user?: TokenPayload }, _res: Response, next: NextFunction): void {
  const payload = verifyToken(getToken(req))
  if (payload.role !== 'ADMIN') throw new AppError('E_ADMIN_FORBIDDEN', '无权限操作', 403)
  req.user = payload
  next()
}
