import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { request } = require('../utils/request')

describe('request', () => {
  beforeEach(() => {
    globalThis.wx = {
      getStorageSync: vi.fn(() => 'token-1'),
      removeStorageSync: vi.fn(),
      reLaunch: vi.fn(),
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
    await expect(request('/goods/1')).rejects.toMatchObject({
      code: 'E_GOODS_OFFLINE',
      message: '商品已下架'
    })
  })

  it('maps transport failures to E_NETWORK', async () => {
    wx.request = vi.fn(({ fail }) => fail({ errMsg: 'request:fail' }))
    await expect(request('/goods')).rejects.toMatchObject({
      code: 'E_NETWORK',
      message: '网络异常，请稍后重试'
    })
  })

  it('clears credentials and redirects when token expires', async () => {
    wx.request = vi.fn(({ success }) => success({ data: { code: 'E_TOKEN_EXPIRED', message: '登录已过期' } }))
    await expect(request('/orders', { needAuth: true })).rejects.toMatchObject({ code: 'E_TOKEN_EXPIRED' })
    expect(wx.removeStorageSync).toHaveBeenCalledWith('token')
    expect(wx.removeStorageSync).toHaveBeenCalledWith('uid')
    expect(wx.removeStorageSync).toHaveBeenCalledWith('openid')
    expect(wx.reLaunch).toHaveBeenCalledWith({ url: '/pages/login/index' })
  })
})
