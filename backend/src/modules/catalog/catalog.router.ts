import { Router } from 'express'
import { prisma } from '../../prisma.js'
import { AppError } from '../../errors.js'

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
    const page = Math.max(1, Number(req.query.page ?? 1) || 1)
    const pageSize = Math.min(100, Math.max(1, Number(req.query.pageSize ?? 20) || 20))
    const categoryId = req.query.categoryId ? Number(req.query.categoryId) : undefined
    const keyword = typeof req.query.keyword === 'string' && req.query.keyword ? req.query.keyword : undefined

    const where: any = { status: 'ON', category: { status: 'ON' } }
    if (categoryId) where.categoryId = categoryId
    if (keyword) where.name = { contains: keyword }

    const [list, total] = await Promise.all([
      prisma.goods.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { id: 'desc' },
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
      where: { id: Number(req.params.id), status: 'ON', category: { status: 'ON' } },
      include: { properties: { include: { values: true }, orderBy: { sort: 'asc' } } }
    })
    if (!goods) throw new AppError('E_GOODS_OFFLINE', '商品已下架', 404)
    res.json({ code: 0, message: 'ok', data: goods })
  } catch (err) { next(err) }
})
