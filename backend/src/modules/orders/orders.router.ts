import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../../prisma.js'
import { requireAuth } from '../../middleware/auth.js'
import { asyncHandler } from '../../middleware/async-handler.js'
import { idSchema } from '../../validation.js'
import { createOrderService } from './orders.service.js'

export const ordersRouter = Router()

const orderSchema = z.object({
  items: z.array(z.object({
    goodsId: z.number().int().positive(),
    qty: z.number().int().positive().max(99),
    propertyValueIds: z.array(z.number().int().positive()).max(20)
      .transform(ids => Array.from(new Set(ids)))
  })).min(1).max(50),
  address: z.object({
    name: z.string().min(1).max(50),
    phone: z.string().regex(/^1\d{10}$/),
    province: z.string().min(1).max(50),
    city: z.string().min(1).max(50),
    district: z.string().min(1).max(50),
    detail: z.string().min(1).max(200)
  }),
  remark: z.string().max(200).default('')
})

function buildService(client: any = prisma) {
  return createOrderService({
    getGoods: id => client.goods.findUnique({ where: { id } }),
    getPropertyValue: (id, goodsId) => client.propertyValue.findFirst({
      where: { id, property: { goodsId } },
      include: { property: true }
    }),
    createOrder: (data: any) => client.order.create({
      data: {
        userId: data.userId,
        status: data.status,
        amount: data.amount,
        addressJson: data.addressJson,
        remark: data.remark,
        items: { create: data.items }
      }
    }),
    getOrder: id => client.order.findUnique({ where: { id }, include: { items: true } }),
    updateOrder: (id: number, data: any) => client.order.update({ where: { id }, data }),
    reduceStock: (goodsId, qty) => client.goods.update({ where: { id: goodsId }, data: { stock: { decrement: qty } } }),
    increaseSales: (goodsId, qty) => client.goods.update({ where: { id: goodsId }, data: { sales: { increment: qty } } }),
    addStock: (goodsId, qty) => client.goods.update({ where: { id: goodsId }, data: { stock: { increment: qty } } }),
    reduceSales: (goodsId, qty) => client.goods.update({ where: { id: goodsId }, data: { sales: { decrement: qty } } }),
    reserveStock: async (goodsId, qty) => {
      const result = await client.goods.updateMany({
        where: { id: goodsId, status: 'ON', stock: { gte: qty } },
        data: { stock: { decrement: qty }, sales: { increment: qty } }
      })
      return result.count === 1
    },
    cancelOrder: async (orderId, userId) => {
      const result = await client.order.updateMany({
        where: { id: orderId, userId, status: 'CREATED' },
        data: { status: 'CANCELLED' }
      })
      return result.count === 1
    }
  })
}

ordersRouter.use('/orders', requireAuth)
ordersRouter.post('/orders/demo', async (req, res, next) => {
  try {
    const input = orderSchema.parse(req.body)
    const order = await prisma.$transaction(tx => buildService(tx).create(req.user!.sub, input))
    res.json({ code: 0, message: 'ok', data: { orderId: order.id, status: order.status, amount: order.amount } })
  } catch (err) { next(err) }
})
ordersRouter.post('/orders/:id/cancel', async (req, res, next) => {
  try {
    const data = await prisma.$transaction(tx => buildService(tx).cancel(idSchema.parse(req.params.id), req.user!.sub))
    res.json({ code: 0, message: 'ok', data })
  } catch (err) { next(err) }
})
ordersRouter.get('/orders', asyncHandler(async (req, res) => {
  const list = await prisma.order.findMany({
    where: { userId: req.user!.sub },
    include: { items: { include: { goods: true } } }
  })
  res.json({ code: 0, message: 'ok', data: { list, total: list.length } })
}))

ordersRouter.get('/orders/:id', async (req, res, next) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: idSchema.parse(req.params.id), userId: req.user!.sub },
      include: { items: { include: { goods: true } } }
    })
    if (!order) {
      res.status(404).json({ code: 'E_ORDER_NOT_FOUND', message: '订单不存在' })
      return
    }
    res.json({ code: 0, message: 'ok', data: order })
  } catch (err) {
    next(err)
  }
})
