import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../../prisma.js'
import { requireAdmin } from '../../middleware/auth.js'
import { asyncHandler } from '../../middleware/async-handler.js'
import { parseId } from '../../validation.js'
import { auditService } from '../audit/audit.service.js'
import { createGoodsService } from './goods.service.js'

export const goodsRouter = Router()

const propertySchema = z.object({
  name: z.string().min(1).max(100),
  sort: z.number().int().default(0),
  values: z.array(z.object({ name: z.string().min(1).max(100), sort: z.number().int().default(0) }))
})

const goodsSchema = z.object({
  categoryId: z.number().int(),
  name: z.string().min(1).max(100),
  characteristic: z.string().max(1000).nullable().default(null),
  pic: z.string().max(500).nullable().default(null),
  picsJson: z.string().max(20000).default('[]'),
  price: z.number().positive(),
  originalPrice: z.number().nullable().default(null),
  stock: z.number().int().min(0),
  status: z.enum(['DRAFT', 'ON', 'OFF', 'DELETED']),
  extJson: z.string().max(20000).nullable().default(null),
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
  update: (id, input) => prisma.$transaction(async (tx: any) => {
    await tx.propertyValue.deleteMany({ where: { property: { goodsId: id } } })
    await tx.property.deleteMany({ where: { goodsId: id } })
    return tx.goods.update({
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
        extJson: input.extJson,
        properties: {
          create: input.properties.map(property => ({
            name: property.name,
            sort: property.sort,
            values: { create: property.values }
          }))
        }
      }
    })
  }),
  setStatus: (id, status) => prisma.goods.update({ where: { id }, data: { status } }).then(g => ({ id: g.id, status: g.status })),
  countOrders: id => prisma.orderItem.count({ where: { goodsId: id } }),
  remove: id => prisma.goods.delete({ where: { id } }).then(g => g.id)
})

goodsRouter.get('/admin/goods', requireAdmin, asyncHandler(async (_req, res) => {
  res.json({ code: 0, message: 'ok', data: await service.list() })
}))
goodsRouter.post('/admin/goods', requireAdmin, async (req, res, next) => {
  try {
    const input = goodsSchema.parse(req.body)
    const created = await service.create(input)
    await auditService.log('ADMIN', req.user!.sub, 'goods.create', input.name)
    res.json({ code: 0, message: 'ok', data: created })
  } catch (err) { next(err) }
})
goodsRouter.put('/admin/goods/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = parseId(req.params.id)
    const input = goodsSchema.parse(req.body)
    const updated = await service.update(id, input)
    await auditService.log('ADMIN', req.user!.sub, 'goods.update', String(id))
    res.json({ code: 0, message: 'ok', data: updated })
  } catch (err) { next(err) }
})
goodsRouter.put('/admin/goods/:id/status', requireAdmin, async (req, res, next) => {
  try {
    const id = parseId(req.params.id)
    const status = z.enum(['DRAFT', 'ON', 'OFF']).parse(req.body.status)
    const updated = await service.setStatus(id, status)
    await auditService.log('ADMIN', req.user!.sub, 'goods.status', `${id}:${status}`)
    res.json({ code: 0, message: 'ok', data: updated })
  } catch (err) { next(err) }
})
goodsRouter.delete('/admin/goods/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = parseId(req.params.id)
    const removed = await service.remove(id)
    await auditService.log('ADMIN', req.user!.sub, 'goods.delete', String(id))
    res.json({ code: 0, message: 'ok', data: { id: removed } })
  } catch (err) { next(err) }
})
