import fs from 'node:fs'
import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  process.env.JWT_SECRET = 'integration-test-secret'
  process.env.UPLOAD_DIR = './tmp-test-uploads'
})

vi.mock('../src/prisma.js', () => ({
  prisma: {
    $transaction: vi.fn(),
    category: { findMany: vi.fn(), create: vi.fn(), update: vi.fn(), count: vi.fn(), delete: vi.fn() },
    goods: { findUnique: vi.fn(), findMany: vi.fn(), findFirst: vi.fn(), count: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn(), delete: vi.fn() },
    mallConfig: { findMany: vi.fn(), upsert: vi.fn() },
    adminUser: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
    user: { findUnique: vi.fn(), create: vi.fn() },
    order: { findMany: vi.fn(), findUnique: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn(), updateMany: vi.fn() },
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
const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d])

afterAll(() => {
  fs.rmSync('./tmp-test-uploads', { recursive: true, force: true })
})

describe('api constraints', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    db.adminUser.findUnique.mockResolvedValue({ id: 1, status: 'NORMAL' })
    db.user.findUnique.mockResolvedValue({ id: 7, status: 'NORMAL' })
    db.$transaction.mockImplementation(async (callback: any) => callback(db))
    db.category.count.mockResolvedValue(0)
    db.category.delete.mockResolvedValue({ id: 1 })
    db.goods.count.mockResolvedValue(2)
    db.goods.delete.mockResolvedValue({ id: 1 })
    db.adminUser.create.mockResolvedValue({ id: 3, username: 'manager', status: 'NORMAL' })
    db.auditLog.create.mockResolvedValue({ id: 1 })
    db.auditLog.findMany.mockResolvedValue([])
    db.auditLog.count.mockResolvedValue(0)
    db.orderItem.count.mockResolvedValue(3)
    db.goods.update.mockResolvedValue({})
    db.goods.updateMany.mockResolvedValue({ count: 1 })
    db.order.updateMany.mockResolvedValue({ count: 1 })
    db.goods.findUnique.mockResolvedValue({ id: 1, price: 100, stock: 5, status: 'ON', name: '沙发' })
    db.order.create.mockResolvedValue({ id: 1, status: 'CREATED', amount: 100 })
    db.order.update.mockResolvedValue({})
  })

  it('rejects non-image uploads', async () => {
    const res = await request(app)
      .post('/api/v1/admin/upload')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', Buffer.from('hello'), { filename: 'note.txt', contentType: 'text/plain' })
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('E_UPLOAD_FAILED')
  })

  it('uses random filenames and nosniff for uploaded images', async () => {
    const res = await request(app)
      .post('/api/v1/admin/upload')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', pngBuffer, { filename: '../../evil.png', contentType: 'image/png' })
    expect(res.status).toBe(200)
    expect(res.body.data.url).toMatch(/^\/uploads\/[a-f0-9]{32}\.png$/)
    const file = await request(app).get(res.body.data.url)
    expect(file.headers['x-content-type-options']).toBe('nosniff')
  })

  it('rejects files whose content is not a real image', async () => {
    const res = await request(app)
      .post('/api/v1/admin/upload')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', Buffer.from('<script>alert(1)</script>'), { filename: 'evil.png', contentType: 'image/png' })
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('E_UPLOAD_FAILED')
  })

  it('returns the goods count when deleting a category in use', async () => {
    const res = await request(app)
      .delete('/api/v1/admin/categories/1')
      .set('Authorization', `Bearer ${adminToken}`)
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('E_CATEGORY_IN_USE')
    expect(res.body.details).toEqual({ goodsCount: 2 })
  })

  it('returns the order count when deleting goods in use', async () => {
    const res = await request(app)
      .delete('/api/v1/admin/goods/1')
      .set('Authorization', `Bearer ${adminToken}`)
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('E_GOODS_IN_USE')
    expect(res.body.details).toEqual({ orderCount: 3 })
  })

  it('rolls back stock and sales inside a transaction when cancelling an order', async () => {
    db.order.findUnique.mockResolvedValue({
      id: 1,
      userId: 7,
      status: 'CREATED',
      items: [{ goodsId: 10, qty: 2 }, { goodsId: 11, qty: 1 }]
    })

    const res = await request(app)
      .post('/api/v1/orders/1/cancel')
      .set('Authorization', `Bearer ${userToken}`)

    expect(res.status).toBe(200)
    expect(db.$transaction).toHaveBeenCalledTimes(1)
    expect(db.order.updateMany).toHaveBeenCalledWith({
      where: { id: 1, userId: 7, status: 'CREATED' },
      data: { status: 'CANCELLED' }
    })
    expect(db.goods.update).toHaveBeenCalledWith({ where: { id: 10 }, data: { stock: { increment: 2 } } })
    expect(db.goods.update).toHaveBeenCalledWith({ where: { id: 11 }, data: { sales: { decrement: 1 } } })
  })

  it('rejects non-admin users on admin endpoints', async () => {
    const res = await request(app)
      .get('/api/v1/admin/goods')
      .set('Authorization', `Bearer ${userToken}`)
    expect(res.status).toBe(403)
    expect(res.body.code).toBe('E_ADMIN_FORBIDDEN')
  })

  it('rejects images larger than 2MB', async () => {
    const res = await request(app)
      .post('/api/v1/admin/upload')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', Buffer.alloc(2 * 1024 * 1024 + 1), { filename: 'big.png', contentType: 'image/png' })
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('E_UPLOAD_FAILED')
  })

  it('writes an audit log when an admin user is created', async () => {
    const res = await request(app)
      .post('/api/v1/admin/admin-users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ username: 'manager', password: 'password123' })
    expect(res.status).toBe(200)
    expect(db.auditLog.create).toHaveBeenCalledWith({
      data: { actorType: 'ADMIN', actorId: 1, action: 'admin_user.create', target: 'manager' }
    })
  })

  it('creates demo orders inside a transaction', async () => {
    const res = await request(app)
      .post('/api/v1/orders/demo')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        items: [{ goodsId: 1, qty: 1, propertyValueIds: [] }],
        address: { name: '张三', phone: '13800000000', province: '北京', city: '北京', district: '朝阳', detail: '测试地址' },
        remark: ''
      })

    expect(res.status).toBe(200)
    expect(db.$transaction).toHaveBeenCalledTimes(1)
  })
})
