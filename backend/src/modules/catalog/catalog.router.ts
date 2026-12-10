import { Router } from 'express'
import { prisma } from '../../prisma.js'
import { AppError } from '../../errors.js'
import { idSchema, paginationSchema } from '../../validation.js'

export const catalogRouter = Router()

catalogRouter.get('/categories', async (_req, res, next) => {
  try {
    const list = await prisma.category.findMany({
      where: { status: 'ON' },
      orderBy: { sort: 'asc' }
    })
    res.json({ code: 0, message: 'ok', data: list })
  } catch (err) { next(err) }
})

catalogRouter.get('/goods', async (req, res, next) => {
  try {
    const { page, pageSize } = paginationSchema.parse(req.query)
    const categoryId = req.query.categoryId ? idSchema.parse(req.query.categoryId) : undefined
    const keyword = typeof req.query.keyword === 'string' && req.query.keyword ? req.query.keyword : undefined
    const orderByParam = typeof req.query.orderBy === 'string' ? req.query.orderBy : ''

    const where: any = { status: 'ON', category: { status: 'ON' } }
    if (categoryId) where.categoryId = categoryId
    if (keyword) where.name = { contains: keyword }
    const orderBy: any = orderByParam === 'addedDown' ? { id: 'desc' }
      : orderByParam === 'ordersDown' ? { sales: 'desc' }
      : orderByParam === 'priceUp' ? { price: 'asc' }
      : orderByParam === 'priceDown' ? { price: 'desc' }
      : { id: 'desc' }

    const [list, total] = await Promise.all([
      prisma.goods.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy,
        include: { properties: { include: { values: true } } }
      }),
      prisma.goods.count({ where })
    ])
    res.json({ code: 0, message: 'ok', data: { list, total } })
  } catch (err) { next(err) }
})

catalogRouter.get('/goods/:id', async (req, res, next) => {
  try {
    const goods = await prisma.goods.findFirst({
      where: { id: idSchema.parse(req.params.id), status: 'ON', category: { status: 'ON' } },
      include: { properties: { include: { values: true }, orderBy: { sort: 'asc' } } }
    })
    if (!goods) {
      const exists = await prisma.goods.findFirst({ where: { id: idSchema.parse(req.params.id) } })
      throw new AppError(
        exists ? 'E_GOODS_OFFLINE' : 'E_GOODS_NOT_FOUND',
        exists ? '商品已下架' : '商品不存在',
        404
      )
    }
    res.json({ code: 0, message: 'ok', data: goods })
  } catch (err) { next(err) }
})
