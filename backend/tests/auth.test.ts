import { describe, expect, it } from 'vitest'
import { adminLogin } from '../src/modules/auth/auth.service'
import { AppError } from '../src/errors'

describe('adminLogin', () => {
  const hash = '$2a$10$abcdefghijklmnopqrstuv'

  it('returns a token for valid credentials', async () => {
    const result = await adminLogin(
      { username: 'admin', password: 'correct' },
      {
        findAdmin: async () => ({ id: 1, username: 'admin', passwordHash: hash, status: 'NORMAL', failedCount: 0, lockedUntil: null, lastLoginAt: null, createdAt: new Date() }),
        compare: async () => true,
        sign: () => 'token',
        now: () => new Date('2026-12-07T10:00:00Z')
      }
    )
    expect(result).toEqual({ token: 'token', adminId: 1, username: 'admin' })
  })

  it('throws E_BAD_CREDENTIAL for a wrong password', async () => {
    await expect(adminLogin(
      { username: 'admin', password: 'wrong' },
      {
        findAdmin: async () => ({ id: 1, username: 'admin', passwordHash: hash, status: 'NORMAL', failedCount: 0, lockedUntil: null, lastLoginAt: null, createdAt: new Date() }),
        compare: async () => false,
        sign: () => 'token',
        now: () => new Date('2026-12-07T10:00:00Z')
      }
    )).rejects.toMatchObject({ code: 'E_BAD_CREDENTIAL' })
  })

  it('throws E_ADMIN_LOCKED when locked', async () => {
    await expect(adminLogin(
      { username: 'admin', password: 'anything' },
      {
        findAdmin: async () => ({ id: 1, username: 'admin', passwordHash: hash, status: 'NORMAL', failedCount: 5, lockedUntil: new Date('2026-12-07T10:10:00Z'), lastLoginAt: null, createdAt: new Date() }),
        compare: async () => true,
        sign: () => 'token',
        now: () => new Date('2026-12-07T10:00:00Z')
      }
    )).rejects.toMatchObject({ code: 'E_ADMIN_LOCKED' })
  })

  it('maps AppError to HTTP 401', () => {
    expect(new AppError('E_ADMIN_DISABLED', '账号已停用', 401).status).toBe(401)
  })
})
