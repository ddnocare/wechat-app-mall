import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'

vi.hoisted(() => {
  process.env.JWT_SECRET = 'integration-test-secret'
  process.env.CORS_ORIGIN = 'http://localhost:5173'
})

vi.mock('../src/prisma.js', () => ({
  prisma: {
    category: { findMany: vi.fn() },
    goods: { findMany: vi.fn(), findFirst: vi.fn(), count: vi.fn() }
  }
}))

import { createApp } from '../src/app.js'

const app = createApp()

describe('cors policy', () => {
  it('allows only the configured origin', async () => {
    const allowed = await request(app)
      .get('/api/v1/categories')
      .set('Origin', 'http://localhost:5173')
    expect(allowed.headers['access-control-allow-origin']).toBe('http://localhost:5173')

    const denied = await request(app)
      .get('/api/v1/categories')
      .set('Origin', 'https://evil.example')
    expect(denied.headers['access-control-allow-origin']).toBeUndefined()
  })
})
