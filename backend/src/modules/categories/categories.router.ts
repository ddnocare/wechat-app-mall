import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../../prisma.js'
import { requireAdmin } from '../../middleware/auth.js'
import { asyncHandler } from '../../middleware/async-handler.js'
import { parseId } from '../../validation.js'
import { auditService } from '../audit/audit.service.js'
import { createCategoryService } from './categories.service.js'

export const categoriesRouter = Router()

const scheme = z.object({
  parentId: z.number().int().nullable(),
  name: z.string().min(1).max(100),
  level: z.union([z.literal(1), z.literal(2)]),
  sort: z.number().int().default(0),
  pic: z.string().max(500).nullable().default(null),
  status: z.enum(['ON', 'OFF'])
})

const service = createCategoryService({
  list: () => prisma.category.findMany({ orderBy: { sort: 'asc' } }),
  create: input => prisma.category.create({ data: input }),
  update: (id, input) => prisma.category.update({ where: { id }, data: input }),
  countGoods: id => prisma.goods.count({ where: { categoryId: id } }),
  hasChildren: id => prisma.category.count({ where: { parentId: id } }).then(n => n > 0),
  remove: id => prisma.category.delete({ where: { id } }).then(c => c.id)
})

categoriesRouter.get('/admin/categories', requireAdmin, asyncHandler(async (_req, res) => {
  res.json({ code: 0, message: 'ok', data: await service.list() })
}))
categoriesRouter.post('/admin/categories', requireAdmin, async (req, res, next) => {
  try {
    const input = scheme.parse(req.body)
    const created = await service.create(input)
    await auditService.log('ADMIN', req.user!.sub, 'category.create', input.name)
    res.json({ code: 0, message: 'ok', data: created })
  } catch (err) { next(err) }
})
categoriesRouter.put('/admin/categories/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = parseId(req.params.id)
    const input = scheme.parse(req.body)
    const updated = await service.update(id, input)
    await auditService.log('ADMIN', req.user!.sub, 'category.update', String(id))
    res.json({ code: 0, message: 'ok', data: updated })
  } catch (err) { next(err) }
})
categoriesRouter.delete('/admin/categories/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = parseId(req.params.id)
    const removed = await service.remove(id)
    await auditService.log('ADMIN', req.user!.sub, 'category.delete', String(id))
    res.json({ code: 0, message: 'ok', data: { id: removed } })
  } catch (err) { next(err) }
})
