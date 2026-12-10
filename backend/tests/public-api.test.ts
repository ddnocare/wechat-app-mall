import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  process.env.JWT_SECRET = 'integration-test-secret'
})

vi.mock('../src/prisma.js', () => ({
  prisma: {
    category: { findMany: vi.fn() },
    goods: { findMany: vi.fn(), findFirst: vi.fn(), count: vi.fn() },
    mallConfig: { findMany: vi.fn() },
    adminUser: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
    user: { findUnique: vi.fn(), create: vi.fn() },
    order: { findMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
    orderItem: { count: vi.fn() },
    propertyValue: { findFirst: vi.fn() },
    auditLog: { create: vi.fn(), findMany: vi.fn(), count: vi.fn() }
  }
}))

import { createApp } from '../src/app.js'
import { prisma } from '../src/prisma.js'

const app = createApp()
const db = prisma as any

describe('public catalog api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    db.category.findMany.mockResolvedValue([
      { id: 1, name: '客厅家具', parentId: null, level: 1, pic: '', status: 'ON' }
    ])
    db.goods.findMany.mockResolvedValue([
      { id: 1, name: '实木沙发', status: 'ON', price: 1299, pic: '/a.png', categoryId: 1 }
    ])
    db.goods.count.mockResolvedValue(1)
    db.goods.findFirst.mockResolvedValue({
      id: 1,
      name: '实木沙发',
      status: 'ON',
      price: 1299,
      properties: []
    })
  })

  it('returns only ON categories', async () => {
    const res = await request(app).get('/api/v1/categories')
    expect(res.status).toBe(200)
    expect(res.body.code).toBe(0)
    expect(db.category.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { status: 'ON' }
    }))
  })

  it('returns only ON goods in ON categories', async () => {
    const res = await request(app).get('/api/v1/goods?categoryId=1&keyword=沙发')
    expect(res.status).toBe(200)
    expect(res.body.code).toBe(0)
    expect(db.goods.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        status: 'ON',
        category: { status: 'ON' },
        categoryId: 1,
        name: { contains: '沙发' }
      })
    }))
  })

  it('returns ON goods detail with properties', async () => {
    const res = await request(app).get('/api/v1/goods/1')
    expect(res.status).toBe(200)
    expect(res.body.code).toBe(0)
    expect(db.goods.findFirst).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({ id: 1, status: 'ON', category: { status: 'ON' } })
    }))
  })

  it('returns E_GOODS_OFFLINE for non-ON goods', async () => {
    db.goods.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: 2, status: 'OFF' })
    const res = await request(app).get('/api/v1/goods/2')
    expect(res.status).toBe(404)
    expect(res.body.code).toBe('E_GOODS_OFFLINE')
  })

  it('returns E_GOODS_NOT_FOUND for missing goods', async () => {
    db.goods.findFirst.mockResolvedValue(null)
    const res = await request(app).get('/api/v1/goods/999')
    expect(res.status).toBe(404)
    expect(res.body.code).toBe('E_GOODS_NOT_FOUND')
  })
})
