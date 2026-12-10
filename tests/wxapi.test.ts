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

  it('reads banners, notices and ad positions from merchant config', async () => {
    wx.setStorageSync('lb_config_center', {
      banners: [{ title: '双11', type: 'index', sort: 1, status: 'ON' }],
      notices: [{ title: '公告一' }, { title: '公告二' }],
      adPositions: [{ key: 'indexPop', url: '/pages/index/index' }]
    })
    const banners = await WXAPI.banners({ type: 'index' })
    expect(banners.data[0].title).toBe('双11')
    const notices = await WXAPI.noticeList({ pageSize: 1 })
    expect(notices.data).toEqual([{ title: '公告一' }])
    const ad = await WXAPI.adPosition('indexPop')
    expect(ad.data.url).toBe('/pages/index/index')
  })

  it('reads shop name, receiver defaults, order status and agreement pages from config', async () => {
    wx.setStorageSync('lb_config_center', {
      shopName: '我的家具',
      defaultReceiverName: '张三',
      defaultReceiverPhone: '13900000000',
      orderStatusDict: { CREATED: '待发货', CANCELLED: '已取消', SHIPPED: '已发货' },
      serviceAgreement: '<p>协议内容</p>'
    })
    const cartInfo = await WXAPI.shippingCarInfo()
    expect(cartInfo.data.shopList[0].name).toBe('我的家具')
    const agreement = await WXAPI.cmsPage('yhxy')
    expect(agreement.data.info.content).toBe('<p>协议内容</p>')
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

  it('normalizes propertyChildIds strings when adding to the cart', async () => {
    const store: Record<string, any> = {}
    wx.getStorageSync = vi.fn(key => key === 'token' ? 'token' : (store[key] ?? ''))
    wx.setStorageSync = vi.fn((key, value) => { store[key] = value })
    wx.request = vi.fn(({ success }) => success({
      data: { code: 0, data: { id: 1, name: '沙发', pic: '/a.png', price: 1299 } }
    }))

    await WXAPI.shippingCarInfoAddItem('token', 1, 2, '1:2,2:5')
    const info = await WXAPI.shippingCarInfo()

    expect(info.data.items[0]).toMatchObject({
      key: '1-2_5',
      propertyValueIds: [2, 5],
      propertyChildIds: '1:2,2:5'
    })
  })

  it('exposes real property value ids so SKU selection reaches the backend', async () => {
    wx.request = vi.fn(({ success }) => success({
      data: {
        code: 0,
        data: {
          id: 1, name: '沙发', pic: '/a.png', price: 100, stock: 5,
          properties: [{ id: 11, name: '颜色', values: [{ id: 21, name: '米白' }, { id: 22, name: '深灰' }] }]
        }
      }
    }))
    const res = await WXAPI.goodsDetailV2({ id: 1 })
    expect(res.data.properties[0].id).toBe(11)
    expect(res.data.properties[0].childsCurGoods.map((item: any) => item.id)).toEqual([21, 22])
    expect(res.data.skuList.map((sku: any) => sku.propertyChildIds)).toEqual(['11:21', '11:22'])
  })

  it('clamps cart quantity between 1 and 99', async () => {
    wx.request = vi.fn(({ success }) => success({
      data: { code: 0, data: { id: 1, name: '沙发', pic: '/a.png', price: 100 } }
    }))

    await WXAPI.shippingCarInfoAddItem('token', 1, 500)
    let info = await WXAPI.shippingCarInfo()
    expect(info.data.items[0].number).toBe(99)

    await WXAPI.shippingCarInfoModifyNumber('token', info.data.items[0].key, -5)
    info = await WXAPI.shippingCarInfo()
    expect(info.data.items[0].number).toBe(1)
  })

  it('accepts both legacy orderDetail argument orders', async () => {
    let url = ''
    wx.getStorageSync = vi.fn(key => key === 'token' ? 'legacy-token' : '')
    wx.request = vi.fn(options => {
      url = options.url
      options.success({ data: { code: 0, data: { id: 7, status: 'CREATED', amount: 100, items: [], addressJson: '{}' } } })
    })

    await WXAPI.orderDetail(7, 'legacy-token')
    expect(url).toContain('/orders/7')

    await WXAPI.orderDetail('legacy-token', 8)
    expect(url).toContain('/orders/8')
  })

  it('normalizes propertyChildIds strings when submitting an order', async () => {
    const store: Record<string, any> = {}
    wx.getStorageSync = vi.fn(key => key === 'token' ? 'token' : (store[key] ?? ''))
    wx.setStorageSync = vi.fn((key, value) => { store[key] = value })
    let captured: any
    wx.request = vi.fn(options => {
      captured = options
      options.success({ data: { code: 0, data: { orderId: 1, amount: 1299 } } })
    })

    await WXAPI.orderCreate('token', JSON.stringify([
      { goodsId: 1, number: 1, propertyChildIds: '1:2' }
    ]))

    expect(captured.data.items[0].propertyValueIds).toEqual([2])
  })
})
