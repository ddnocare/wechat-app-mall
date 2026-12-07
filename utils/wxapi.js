const { request } = require('./request')

const ok = data => ({ code: 0, msg: 'ok', data })
const fail = err => ({ code: err.code || 'E_INTERNAL', msg: err.message || '请求失败', data: null })

function cart() {
  return wx.getStorageSync('cart') || []
}

function saveCart(items) {
  wx.setStorageSync('cart', items)
}

function cartKey(goodsId, propertyValueIds = []) {
  return `${goodsId}-${[...propertyValueIds].sort((a, b) => a - b).join('_')}`
}

const WXAPI = {
  async queryConfigBatch() {
    try {
      const data = await request('/config/mall')
      return ok(Object.entries(data).map(([key, value]) => ({ key, value })))
    } catch (err) { return fail(err) }
  },

  async goodsCategory() {
    try {
      const list = await request('/categories')
      return ok(list.map(item => ({
        id: item.id,
        name: item.name,
        pid: item.parentId || 0,
        level: item.level,
        icon: item.pic || ''
      })))
    } catch (err) { return fail(err) }
  },

  async goodsv2(params = {}) {
    try {
      const query = new URLSearchParams()
      if (params.categoryId) query.set('categoryId', params.categoryId)
      if (params.page) query.set('page', params.page)
      if (params.pageSize) query.set('pageSize', params.pageSize)
      if (params.name || params.keyword) query.set('keyword', params.name || params.keyword)
      const data = await request(`/goods?${query.toString()}`)
      const result = (data.list || []).map(item => ({
        id: item.id,
        name: item.name,
        characteristic: item.characteristic,
        pic: item.pic,
        price: item.price,
        originalPrice: item.originalPrice,
        sales: item.sales,
        properties: []
      }))
      return ok({ result, total: data.total || 0 })
    } catch (err) { return fail(err) }
  },

  async goodsDetailV2({ id }) {
    try {
      const data = await request(`/goods/${id}`)
      return ok({
        ...data,
        properties: (data.properties || []).map((p, index) => ({
          id: index + 1,
          name: p.name,
          childs: (p.values || []).map((v, valueIndex) => ({ id: valueIndex + 1, name: v.name }))
        })),
        hasAddition: false,
        goodsAddition: [],
        reputation: []
      })
    } catch (err) { return fail(err) }
  },

  async goodsAddition() { return ok([]) },
  async goodsFavCheck() { return ok(false) },
  async goodsReputationV2() { return ok({ result: [], total: 0 }) },

  async shippingCarInfo() {
    const items = cart()
    return ok({
      items,
      shopList: [{
        id: 0,
        name: '家具商城',
        goodsList: items,
        items
      }]
    })
  },

  async shippingCarInfoAddItem(token, goodsId, number = 1, propertyValueIds = []) {
    try {
      const detail = await request(`/goods/${goodsId}`)
      const items = cart()
      const key = cartKey(goodsId, propertyValueIds)
      const existing = items.find(item => item.key === key)
      if (existing) existing.number += Number(number)
      else items.push({
        key,
        goodsId,
        number: Number(number),
        name: detail.name,
        pic: detail.pic,
        characteristic: detail.characteristic,
        price: detail.price,
        propertyValueIds
      })
      saveCart(items)
      return ok({})
    } catch (err) { return fail(err) }
  },

  async shippingCarInfoModifyNumber(token, key, number) {
    const items = cart().map(item => item.key === key ? { ...item, number: Number(number) } : item)
    saveCart(items)
    return ok({})
  },

  async shippingCarInfoRemoveItem(token, key) {
    saveCart(cart().filter(item => item.key !== key))
    return ok({})
  },

  async shippingCartSelected(token, key, selected) {
    saveCart(cart().map(item => item.key === key ? { ...item, selected } : item))
    return ok({})
  },

  async orderCreate(token, goodsJsonStr, address, remark = '') {
    try {
      let payload
      if (typeof goodsJsonStr === 'string') {
        const parsed = JSON.parse(goodsJsonStr)
        payload = Array.isArray(parsed) ? { items: parsed, address, remark } : parsed
      } else {
        payload = goodsJsonStr
      }
      const items = (payload.items || []).map(item => ({
        goodsId: item.goodsId,
        qty: item.number || item.qty || 1,
        propertyValueIds: item.propertyValueIds || item.sku || []
      }))
      const data = await request('/orders/demo', { method: 'POST', needAuth: true, data: { items, address, remark } })
      saveCart([])
      return ok(data)
    } catch (err) { return fail(err) }
  },

  async orderList(token) {
    try {
      const data = await request('/orders', { needAuth: true })
      return ok({ result: data.list || [], total: data.total || 0 })
    } catch (err) { return fail(err) }
  },

  async orderDetail(id, token) {
    try {
      const data = await request('/orders', { needAuth: true })
      const order = (data.list || []).find(item => String(item.id) === String(id))
      if (!order) return fail({ code: 'E_ORDER_NOT_FOUND', message: '订单不存在' })
      return ok(order)
    } catch (err) { return fail(err) }
  },

  async defaultAddress() { return ok(null) },
  async userDetail() {
    return ok({ id: wx.getStorageSync('uid') || 0, nickname: '家具用户', avatar: '' })
  },
  async orderStatistics() { return ok({}) },
  async userAmount() { return ok({ balance: 0, score: 0, growth: 0 }) },
  async banners() { return ok([]) },
  async noticeList() { return ok([]) },
  async cmsCategories() { return ok([]) },
  async adPosition() { return ok([]) },
  async coupons() { return ok([]) }
}

module.exports = WXAPI
