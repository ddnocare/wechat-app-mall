import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { request } = require('../utils/request')

describe('request', () => {
  beforeEach(() => {
    globalThis.wx = {
      getStorageSync: vi.fn(() => 'token-1'),
      request: vi.fn(({ success }) => success({ data: { code: 0, message: 'ok', data: { id: 1 } } }))
    } as any
  })

  it('adds bearer token and resolves data', async () => {
    const data = await request('/config/mall', { needAuth: true })
    expect(data).toEqual({ id: 1 })
    expect(wx.request.mock.calls[0][0].header.Authorization).toBe('Bearer token-1')
  })

  it('rejects business errors with code', async () => {
    wx.request = vi.fn(({ success }) => success({ data: { code: 'E_GOODS_OFFLINE', message: '商品已下架' } }))
    await expect(request('/goods/1')).rejects.toMatchObject({ code: 'E_GOODS_OFFLINE' })
  })
})
