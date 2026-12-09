import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  process.env.JWT_SECRET = 'integration-test-secret'
})

vi.mock('../src/prisma.js', () => ({
  prisma: {
    $transaction: vi.fn(),
    category: { findMany: vi.fn(), create: vi.fn() },
    goods: { findUnique: vi.fn(), findMany: vi.fn(), findFirst: vi.fn(), count: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    mallConfig: { findMany: vi.fn() },
    adminUser: { findUnique: vi.fn() },
    user: { findUnique: vi.fn() },
    order: { findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
    orderItem: { count: vi.fn() },
    propertyValue: { findFirst: vi.fn() },
    auditLog: { create: vi.fn(), findMany: vi.fn(), count: vi.fn() }
  }
}))

import { createApp } from '../src/app.js'
import { signToken } from '../src/middleware/auth.js'
import { prisma } from '../src/prisma.js'

const app = createApp()
const db = prisma as any
const adminToken = signToken({ sub: 1, role: 'ADMIN' }, '1h')
const userToken = signToken({ sub: 7, role: 'USER' }, '1h')

const category = { id: 1, name: '客厅家具', parentId: null, level: 1, sort: 0, pic: null, status: 'ON' }
const goods = {
  id: 1,
  categoryId: 1,
  name: '实木沙发',
  characteristic: '胡桃木色',
  pic: '/uploads/sofa.png',
  picsJson: '[]',
  price: 1299,
  originalPrice: 1999,
  stock: 5,
  status: 'ON',
  properties: []
}
const order = {
  id: 1,
  userId: 7,
  status: 'CREATED',
  amount: 1299,
  addressJson: JSON.stringify({ name: '张三', phone: '13800000000' }),
  createdAt: '2026-12-08T00:00:00.000Z',
  items: [{ id: 1, goodsId: 1, qty: 1, price: 1299, propertySnapshotJson: '[]' }]
}

describe('end-to-end demo flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    db.$transaction.mockImplementation(async (callback: any) => callback(db))
    db.adminUser.findUnique.mockResolvedValue({ id: 1, status: 'NORMAL' })
    db.user.findUnique.mockResolvedValue({ id: 7, status: 'NORMAL' })

    db.category.create.mockResolvedValue(category)
    db.category.findMany.mockResolvedValue([category])
    db.goods.create.mockResolvedValue(goods)
    db.goods.findMany.mockResolvedValue([goods])
    db.goods.findFirst.mockResolvedValue(goods)
    db.goods.findUnique.mockResolvedValue(goods)
    db.goods.count.mockResolvedValue(1)
    db.goods.update.mockResolvedValue({})
    db.goods.updateMany.mockResolvedValue({ count: 1 })
    db.order.updateMany.mockResolvedValue({ count: 1 })
    db.propertyValue.findFirst.mockResolvedValue(null)

    db.order.create.mockResolvedValue(order)
    db.order.findMany.mockResolvedValue([order])
    db.order.findFirst.mockResolvedValue(order)
    db.order.update.mockResolvedValue({})
  })

  it('onboards goods in admin and completes a demo order in C-end apis', async () => {
    const createdCategory = await request(app)
      .post('/api/v1/admin/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ parentId: null, name: category.name, level: 1, sort: 0, pic: null, status: 'ON' })
    expect(createdCategory.status).toBe(200)

    const createdGoods = await request(app)
      .post('/api/v1/admin/goods')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        categoryId: 1,
        name: goods.name,
        characteristic: goods.characteristic,
        pic: goods.pic,
        picsJson: '[]',
        price: goods.price,
        originalPrice: goods.originalPrice,
        stock: goods.stock,
        status: 'ON',
        properties: []
      })
    expect(createdGoods.status).toBe(200)

    const catalog = await request(app).get('/api/v1/goods')
    expect(catalog.body.data.list).toHaveLength(1)

    const placed = await request(app)
      .post('/api/v1/orders/demo')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        items: [{ goodsId: 1, qty: 1, propertyValueIds: [] }],
        address: { name: '张三', phone: '13800000000', province: '北京', city: '北京', district: '朝阳', detail: '测试地址' },
        remark: ''
      })
    expect(placed.status).toBe(200)
    expect(placed.body.data.orderId).toBe(1)

    const detail = await request(app)
      .get('/api/v1/orders/1')
      .set('Authorization', `Bearer ${userToken}`)
    expect(detail.status).toBe(200)
    expect(detail.body.data.status).toBe('CREATED')
    expect(detail.body.data.items).toHaveLength(1)
  })
})
