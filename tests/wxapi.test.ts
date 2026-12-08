import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const WXAPI = require('../utils/wxapi')

describe('wxapi compatibility', () => {
  beforeEach(() => {
    const store: Record<string, any> = { cart: [] }
    globalThis.wx = {
      getStorageSync: vi.fn(key => store[key] ?? ''),
      setStorageSync: vi.fn((key, value) => { store[key] = value }),
      removeStorageSync: vi.fn(),
      reLaunch: vi.fn(),
      request: vi.fn()
    } as any
  })

  it('maps mall config to apifm-shaped rows', async () => {
    wx.request = vi.fn(({ success }) => success({
      data: { code: 0, data: { mallName: '家具商城', hotSearchWords: '沙发', shareTitle: '家具商城' } }
    }))
    const res = await WXAPI.queryConfigBatch('mallName,hotSearchWords')
    expect(res.code).toBe(0)
    expect(res.data).toEqual(expect.arrayContaining([{ key: 'mallName', value: '家具商城' }]))
  })

  it('stores and reads local cart items', async () => {
    wx.request = vi.fn(({ success }) => success({
      data: { code: 0, data: { id: 1, name: '沙发', pic: '/static/placeholder.svg', characteristic: '三人位', price: 1299 } }
    }))
    const add = await WXAPI.shippingCarInfoAddItem('token', 1, 2, [10])
    expect(add.code).toBe(0)
    const info = await WXAPI.shippingCarInfo('token')
    expect(info.data.items[0]).toMatchObject({ goodsId: 1, number: 2 })
  })

  it('exposes stable copy for business errors', async () => {
    wx.request = vi.fn(({ success }) => success({
      data: { code: 'E_STOCK_INSUFFICIENT', message: 'raw backend message' }
    }))
    const res = await WXAPI.goodsDetailV2({ id: 1 })
    expect(res).toMatchObject({
      code: 'E_STOCK_INSUFFICIENT',
      msg: '库存不足，请调整数量'
    })
  })

  it('blocks checkout without a token and redirects to login', async () => {
    const res = await WXAPI.orderCreate('', [{ goodsId: 1, number: 1 }])
    expect(res).toMatchObject({ code: 'E_UNAUTHORIZED', msg: '请先登录' })
    expect(wx.request).not.toHaveBeenCalled()
    expect(wx.reLaunch).toHaveBeenCalledWith({ url: '/pages/login/index' })
  })
})
