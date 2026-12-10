import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  process.env.JWT_SECRET = 'integration-test-secret'
})

vi.mock('../src/prisma.js', () => ({
  prisma: {
    category: { findMany: vi.fn() },
    goods: { findMany: vi.fn(), findFirst: vi.fn(), count: vi.fn() },
    mallConfig: { findMany: vi.fn(), upsert: vi.fn() },
    adminUser: { findUnique: vi.fn() },
    user: { findUnique: vi.fn(), create: vi.fn() },
    order: { findMany: vi.fn(), findFirst: vi.fn(), create: vi.fn(), update: vi.fn() },
    orderItem: { count: vi.fn() },
    propertyValue: { findFirst: vi.fn() },
    auditLog: { findMany: vi.fn(), count: vi.fn(), create: vi.fn() }
  }
}))

import { createApp } from '../src/app.js'
import { signToken } from '../src/middleware/auth.js'
import { prisma } from '../src/prisma.js'

const app = createApp()
const db = prisma as any
const adminToken = signToken({ sub: 1, role: 'ADMIN' }, '1h')
const userToken = signToken({ sub: 7, role: 'USER' }, '1h')

describe('numeric validation', () => {
  it('rejects negative pageSize', async () => {
    const res = await request(app).get('/api/v1/goods?pageSize=-1')
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('E_VALIDATION')
  })

  it('rejects non-numeric order ids', async () => {
    db.user.findUnique.mockResolvedValue({ id: 7, status: 'NORMAL' })
    const res = await request(app)
      .get('/api/v1/orders/not-a-number')
      .set('Authorization', `Bearer ${userToken}`)
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('E_VALIDATION')
  })

  it('rejects non-numeric audit pagination', async () => {
    db.adminUser.findUnique.mockResolvedValue({ id: 1, status: 'NORMAL' })
    const res = await request(app)
      .get('/api/v1/admin/audit-logs?page=abc')
      .set('Authorization', `Bearer ${adminToken}`)
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('E_VALIDATION')
  })

  it('maps invalid config values to a 400 instead of 500', async () => {
    db.adminUser.findUnique.mockResolvedValue({ id: 1, status: 'NORMAL' })
    const res = await request(app)
      .put('/api/v1/admin/config/mall/banners')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ value: '{not-json' })
    expect(res.status).toBe(400)
    expect(res.body.code).toBe('E_CONFIG_INVALID')
  })
})
