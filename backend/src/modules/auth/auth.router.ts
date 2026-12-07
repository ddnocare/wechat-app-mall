import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { prisma } from '../../prisma.js'
import { signToken } from '../../middleware/auth.js'
import { AppError } from '../../errors.js'
import { adminLogin } from './auth.service.js'

export const authRouter = Router()

authRouter.post('/admin/auth/login', async (req, res, next) => {
  try {
    const { username, password } = req.body as { username?: string; password?: string }
    if (!username || !password) throw new AppError('E_UNAUTHORIZED', '请输入账号和密码', 400)
    const result = await adminLogin(
      { username, password },
      {
        findAdmin: name => prisma.adminUser.findUnique({ where: { username: name } }),
        compare: (plain, hash) => bcrypt.compare(plain, hash),
        sign: payload => signToken(payload, '8h'),
        now: () => new Date(),
        recordFailure: async (adminId, failedCount, now) => {
          const lockedUntil = failedCount >= 5 ? new Date(now.getTime() + 15 * 60 * 1000) : null
          await prisma.adminUser.update({ where: { id: adminId }, data: { failedCount, lockedUntil } })
        },
        resetFailures: async adminId => {
          await prisma.adminUser.update({ where: { id: adminId }, data: { failedCount: 0, lockedUntil: null, lastLoginAt: new Date() } })
        }
      }
    )
    res.json({ code: 0, message: 'ok', data: result })
  } catch (err) {
    next(err)
  }
})
