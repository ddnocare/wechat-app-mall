import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../../prisma.js'
import { requireAdmin } from '../../middleware/auth.js'
import { createCategoryService } from './categories.service.js'

export const categoriesRouter = Router()

const scheme = z.object({
  parentId: z.number().int().nullable(),
  name: z.string().min(1),
  level: z.union([z.literal(1), z.literal(2)]),
  sort: z.number().int().default(0),
  pic: z.string().nullable().default(null),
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

categoriesRouter.get('/admin/categories', requireAdmin, async (_req, res) => {
  res.json({ code: 0, message: 'ok', data: await service.list() })
})
categoriesRouter.post('/admin/categories', requireAdmin, async (req, res, next) => {
  try {
    const input = scheme.parse(req.body)
    res.json({ code: 0, message: 'ok', data: await service.create(input) })
  } catch (err) { next(err) }
})
categoriesRouter.put('/admin/categories/:id', requireAdmin, async (req, res, next) => {
  try {
    const input = scheme.parse(req.body)
    res.json({ code: 0, message: 'ok', data: await service.update(Number(req.params.id), input) })
  } catch (err) { next(err) }
})
categoriesRouter.delete('/admin/categories/:id', requireAdmin, async (req, res, next) => {
  try {
    res.json({ code: 0, message: 'ok', data: { id: await service.remove(Number(req.params.id)) } })
  } catch (err) { next(err) }
})
