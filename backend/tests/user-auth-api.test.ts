import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  process.env.JWT_SECRET = 'integration-test-secret'
})

vi.mock('../src/prisma.js', () => ({
  prisma: {
    category: { findMany: vi.fn() },
    goods: { findMany: vi.fn(), findFirst: vi.fn(), count: vi.fn(), findUnique: vi.fn(), update: vi.fn() },
    mallConfig: { findMany: vi.fn() },
    adminUser: { findUnique: vi.fn() },
    user: { findUnique: vi.fn(), create: vi.fn() },
    order: { findMany: vi.fn(), findFirst: vi.fn(), findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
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

describe('user auth api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    db.order.findMany.mockResolvedValue([])
  })

  it('rejects an issued token when the user is disabled', async () => {
    const token = signToken({ sub: 7, role: 'USER' }, '1h')
    db.user.findUnique.mockResolvedValue({ id: 7, status: 'DISABLED' })

    const res = await request(app)
      .get('/api/v1/orders')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(401)
    expect(res.body.code).toBe('E_USER_DISABLED')
    expect(db.order.findMany).not.toHaveBeenCalled()
  })
})
