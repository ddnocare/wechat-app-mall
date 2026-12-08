import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../../prisma.js'
import { requireAdmin } from '../../middleware/auth.js'
import { createGoodsService } from './goods.service.js'

export const goodsRouter = Router()

const propertySchema = z.object({
  name: z.string().min(1),
  sort: z.number().int().default(0),
  values: z.array(z.object({ name: z.string().min(1), sort: z.number().int().default(0) }))
})

const goodsSchema = z.object({
  categoryId: z.number().int(),
  name: z.string().min(1),
  characteristic: z.string().nullable().default(null),
  pic: z.string().nullable().default(null),
  picsJson: z.string().default('[]'),
  price: z.number().positive(),
  originalPrice: z.number().nullable().default(null),
  stock: z.number().int().min(0),
  status: z.enum(['DRAFT', 'ON', 'OFF', 'DELETED']),
  extJson: z.string().nullable().default(null),
  properties: z.array(propertySchema).default([])
})

const service = createGoodsService({
  list: () => prisma.goods.findMany({ include: { properties: { include: { values: true } } } }),
  get: id => prisma.goods.findUnique({ where: { id }, include: { properties: { include: { values: true } } } }),
  create: input => prisma.goods.create({
    data: {
      categoryId: input.categoryId,
      name: input.name,
      characteristic: input.characteristic,
      pic: input.pic,
      picsJson: input.picsJson,
      price: input.price,
      originalPrice: input.originalPrice,
      stock: input.stock,
      status: input.status,
      extJson: input.extJson,
      properties: {
        create: input.properties.map(property => ({
          name: property.name,
          sort: property.sort,
          values: { create: property.values }
        }))
      }
    }
  }),
  update: (id, input) => prisma.goods.update({
    where: { id },
    data: {
      categoryId: input.categoryId,
      name: input.name,
      characteristic: input.characteristic,
      pic: input.pic,
      picsJson: input.picsJson,
      price: input.price,
      originalPrice: input.originalPrice,
      stock: input.stock,
      status: input.status,
      extJson: input.extJson
    }
  }),
  setStatus: (id, status) => prisma.goods.update({ where: { id }, data: { status } }).then(g => ({ id: g.id, status: g.status })),
  countOrders: id => prisma.orderItem.count({ where: { goodsId: id } }),
  remove: id => prisma.goods.delete({ where: { id } }).then(g => g.id)
})

goodsRouter.get('/admin/goods', requireAdmin, async (_req, res) => {
  res.json({ code: 0, message: 'ok', data: await service.list() })
})
goodsRouter.post('/admin/goods', requireAdmin, async (req, res, next) => {
  try {
    res.json({ code: 0, message: 'ok', data: await service.create(goodsSchema.parse(req.body)) })
  } catch (err) { next(err) }
})
goodsRouter.put('/admin/goods/:id', requireAdmin, async (req, res, next) => {
  try {
    res.json({ code: 0, message: 'ok', data: await service.update(Number(req.params.id), goodsSchema.parse(req.body)) })
  } catch (err) { next(err) }
})
goodsRouter.put('/admin/goods/:id/status', requireAdmin, async (req, res, next) => {
  try {
    const status = z.enum(['DRAFT', 'ON', 'OFF']).parse(req.body.status)
    res.json({ code: 0, message: 'ok', data: await service.setStatus(Number(req.params.id), status) })
  } catch (err) { next(err) }
})
goodsRouter.delete('/admin/goods/:id', requireAdmin, async (req, res, next) => {
  try {
    res.json({ code: 0, message: 'ok', data: { id: await service.remove(Number(req.params.id)) } })
  } catch (err) { next(err) }
})
