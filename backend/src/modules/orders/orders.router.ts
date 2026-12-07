import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../../prisma.js'
import { requireAuth } from '../../middleware/auth.js'
import { createOrderService } from './orders.service.js'

export const ordersRouter = Router()

const orderSchema = z.object({
  items: z.array(z.object({
    goodsId: z.number().int(),
    qty: z.number().int().positive(),
    propertyValueIds: z.array(z.number().int())
  })).min(1),
  address: z.object({
    name: z.string(),
    phone: z.string().regex(/^1\d{10}$/),
    province: z.string(),
    city: z.string(),
    district: z.string(),
    detail: z.string()
  }),
  remark: z.string().default('')
})

const service = createOrderService({
  getGoods: id => prisma.goods.findUnique({ where: { id } }),
  getPropertyValue: (id, goodsId) => prisma.propertyValue.findFirst({
    where: { id, property: { goodsId } },
    include: { property: true }
  }),
  createOrder: (data: any) => prisma.order.create({
    data: {
      userId: data.userId,
      status: data.status,
      amount: data.amount,
      addressJson: data.addressJson,
      remark: data.remark,
      items: { create: data.items }
    }
  }),
  getOrder: id => prisma.order.findUnique({ where: { id }, include: { items: true } }),
  updateOrder: (id: number, data: any) => prisma.order.update({ where: { id }, data }),
  reduceStock: (goodsId, qty) => prisma.goods.update({ where: { id: goodsId }, data: { stock: { decrement: qty } } }),
  increaseSales: (goodsId, qty) => prisma.goods.update({ where: { id: goodsId }, data: { sales: { increment: qty } } }),
  addStock: (goodsId, qty) => prisma.goods.update({ where: { id: goodsId }, data: { stock: { increment: qty } } }),
  reduceSales: (goodsId, qty) => prisma.goods.update({ where: { id: goodsId }, data: { sales: { decrement: qty } } })
})

ordersRouter.use(requireAuth)
ordersRouter.post('/orders/demo', async (req, res, next) => {
  try {
    const input = orderSchema.parse(req.body)
    const order = await service.create(req.user!.sub, input)
    res.json({ code: 0, message: 'ok', data: { orderId: order.id, status: order.status, amount: order.amount } })
  } catch (err) { next(err) }
})
ordersRouter.post('/orders/:id/cancel', async (req, res, next) => {
  try {
    const data = await service.cancel(Number(req.params.id), req.user!.sub)
    res.json({ code: 0, message: 'ok', data })
  } catch (err) { next(err) }
})
ordersRouter.get('/orders', async (req, res) => {
  const list = await prisma.order.findMany({
    where: { userId: req.user!.sub },
    include: { items: { include: { goods: true } } }
  })
  res.json({ code: 0, message: 'ok', data: { list, total: list.length } })
})

ordersRouter.get('/orders/:id', async (req, res, next) => {
  try {
    const order = await prisma.order.findFirst({
      where: { id: Number(req.params.id), userId: req.user!.sub },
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
