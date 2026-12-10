import bcrypt from 'bcryptjs'
import request from 'supertest'
import { beforeEach, describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  process.env.JWT_SECRET = 'integration-test-secret'
})

vi.mock('../src/prisma.js', () => ({
  prisma: {
    category: { findMany: vi.fn(), create: vi.fn(), update: vi.fn(), count: vi.fn(), delete: vi.fn() },
    goods: { findMany: vi.fn(), findFirst: vi.fn(), count: vi.fn(), create: vi.fn(), update: vi.fn(), delete: vi.fn() },
    mallConfig: { findMany: vi.fn(), upsert: vi.fn() },
    adminUser: { findUnique: vi.fn(), findMany: vi.fn(), create: vi.fn(), update: vi.fn() },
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

describe('admin auth api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('rejects an already issued token when the admin is disabled', async () => {
    const token = signToken({ sub: 1, role: 'ADMIN' }, '1h')
    db.adminUser.findUnique.mockResolvedValue({ id: 1, status: 'DISABLED' })

    const res = await request(app)
      .get('/api/v1/admin/goods')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(401)
    expect(res.body.code).toBe('E_ADMIN_DISABLED')
  })

  it('locks the account on the fifth failed login', async () => {
    const passwordHash = bcrypt.hashSync('correct-password', 10)
    const state = {
      id: 2,
      username: 'admin',
      passwordHash,
      status: 'NORMAL',
      failedCount: 0,
      lockedUntil: null as Date | null,
      lastLoginAt: null as Date | null,
      createdAt: new Date()
    }
    db.adminUser.findUnique.mockImplementation(async () => ({ ...state }))
    db.adminUser.update.mockImplementation(async ({ data }: any) => {
      if (data.failedCount !== undefined) {
        state.failedCount = typeof data.failedCount === 'object' && data.failedCount.increment
          ? state.failedCount + data.failedCount.increment
          : data.failedCount
      }
      if (data.lockedUntil !== undefined) state.lockedUntil = data.lockedUntil ? new Date(data.lockedUntil) : null
      if (data.status) state.status = data.status
      return { ...state }
    })

    for (let i = 0; i < 4; i++) {
      const res = await request(app)
        .post('/api/v1/admin/auth/login')
        .send({ username: 'admin', password: 'wrong-password' })
      expect(res.status).toBe(401)
      expect(res.body.code).toBe('E_BAD_CREDENTIAL')
    }

    const fifth = await request(app)
      .post('/api/v1/admin/auth/login')
      .send({ username: 'admin', password: 'wrong-password' })
    expect(fifth.status).toBe(401)
    expect(fifth.body.code).toBe('E_ADMIN_LOCKED')

    const lockedCorrect = await request(app)
      .post('/api/v1/admin/auth/login')
      .send({ username: 'admin', password: 'correct-password' })
    expect(lockedCorrect.status).toBe(401)
    expect(lockedCorrect.body.code).toBe('E_ADMIN_LOCKED')
  })
})
