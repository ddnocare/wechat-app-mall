import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { loadConfig } from '../config.js'
import { AppError } from '../errors.js'
import { prisma } from '../prisma.js'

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
  return jwt.sign(payload, loadConfig().jwtSecret, {
    algorithm: 'HS256',
    expiresIn: expiresIn as jwt.SignOptions['expiresIn']
  })
}

export function verifyToken(token: string): TokenPayload {
  try {
    return jwt.verify(token, loadConfig().jwtSecret, { algorithms: ['HS256'] }) as unknown as TokenPayload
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

export async function requireAuth(req: Request & { user?: TokenPayload }, _res: Response, next: NextFunction): Promise<void> {
  try {
    const payload = verifyToken(getToken(req))
    const user = await prisma.user.findUnique({ where: { id: payload.sub } })
    if (!user || user.status !== 'NORMAL') throw new AppError('E_USER_DISABLED', '账号已停用，请联系客服', 401)
    req.user = payload
    next()
  } catch (err) {
    next(err)
  }
}

export async function requireAdmin(req: Request & { user?: TokenPayload }, _res: Response, next: NextFunction): Promise<void> {
  try {
    const payload = verifyToken(getToken(req))
    if (payload.role !== 'ADMIN') throw new AppError('E_ADMIN_FORBIDDEN', '无权限操作', 403)
    const admin = await prisma.adminUser.findUnique({ where: { id: payload.sub } })
    if (!admin || admin.status !== 'NORMAL') throw new AppError('E_ADMIN_DISABLED', '账号已停用，请联系管理员', 401)
    req.user = payload
    next()
  } catch (err) {
    next(err)
  }
}
