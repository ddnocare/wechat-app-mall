import { Router } from 'express'
import { requireAdmin } from '../../middleware/auth.js'
import { paginationSchema } from '../../validation.js'
import { auditService } from './audit.service.js'

export const auditRouter = Router()

auditRouter.get('/admin/audit-logs', requireAdmin, async (req, res, next) => {
  try {
    const { page, pageSize } = paginationSchema.parse(req.query)
    res.json({ code: 0, message: 'ok', data: await auditService.list(page, pageSize) })
  } catch (err) { next(err) }
})
