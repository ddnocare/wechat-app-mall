import { Router } from 'express'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { requireAdmin } from '../../middleware/auth.js'
import { prisma } from '../../prisma.js'
import { parseId } from '../../validation.js'
import { asyncHandler } from '../../middleware/async-handler.js'
import { auditService } from '../audit/audit.service.js'
import { createAdminUserService } from './admin-users.service.js'

export const adminUsersRouter = Router()

const service = createAdminUserService({
  list: () => prisma.adminUser.findMany({ select: { id: true, username: true, status: true, lastLoginAt: true } }),
  create: async (username, passwordHash) => {
    const created: any = await prisma.adminUser.create({
      data: { username, passwordHash },
      select: { id: true, username: true, status: true, lastLoginAt: true }
    })
    return { id: created.id, username: created.username, status: created.status, lastLoginAt: created.lastLoginAt }
  },
  find: id => prisma.adminUser.findUnique({ where: { id } }),
  setStatus: (id, status) => prisma.adminUser.update({ where: { id }, data: { status } }),
  hash: plain => bcrypt.hash(plain, 10)
})

adminUsersRouter.get('/admin/admin-users', requireAdmin, asyncHandler(async (_req, res) => {
  res.json({ code: 0, message: 'ok', data: await service.list() })
}))
adminUsersRouter.post('/admin/admin-users', requireAdmin, async (req, res, next) => {
  try {
    const input = z.object({ username: z.string().min(3), password: z.string().min(8) }).parse(req.body)
    const created = await service.create(input.username, input.password)
    await auditService.log('ADMIN', req.user!.sub, 'admin_user.create', input.username)
    res.json({ code: 0, message: 'ok', data: created })
  } catch (err) { next(err) }
})
adminUsersRouter.put('/admin/admin-users/:id/status', requireAdmin, async (req, res, next) => {
  try {
    const status = z.enum(['NORMAL', 'DISABLED']).parse(req.body.status)
    const data = await service.setStatus(req.user!.sub, parseId(req.params.id), status)
    await auditService.log('ADMIN', req.user!.sub, 'admin_user.status', req.params.id)
    res.json({ code: 0, message: 'ok', data })
  } catch (err) { next(err) }
})
