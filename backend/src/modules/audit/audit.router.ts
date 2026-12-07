import { Router } from 'express'
import { requireAdmin } from '../../middleware/auth.js'
import { auditService } from './audit.service.js'

export const auditRouter = Router()

auditRouter.use(requireAdmin)
auditRouter.get('/admin/audit-logs', async (req, res) => {
  const page = Number(req.query.page ?? 1)
  const pageSize = Number(req.query.pageSize ?? 20)
  res.json({ code: 0, message: 'ok', data: await auditService.list(page, pageSize) })
})
