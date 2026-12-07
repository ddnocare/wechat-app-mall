import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

describe('auth', () => {
  beforeEach(() => {
    globalThis.wx = {
      getStorageSync: vi.fn(() => ''),
      setStorageSync: vi.fn(),
      removeStorageSync: vi.fn(),
      checkSession: vi.fn(({ fail }) => fail()),
      login: vi.fn(({ success }) => success({ code: 'code-1' })),
      request: vi.fn(({ success }) => success({
        data: { code: 0, data: { token: 'new-token', adminId: 1, userInfo: { id: 7, openid: 'openid-1' } } }
      }))
    } as any
  })

  it('logs in silently and stores token/uid', async () => {
    const AUTH = require('../utils/auth')
    const res = await AUTH.login()
    expect(res.code).toBe(0)
    expect(wx.setStorageSync).toHaveBeenCalledWith('token', 'new-token')
    expect(wx.setStorageSync).toHaveBeenCalledWith('uid', 7)
  })
})
