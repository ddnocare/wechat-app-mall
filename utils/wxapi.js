const { request } = require('./request')
const { getErrorMessage } = require('./errors.js')
const CC = require('./config-center.js')

const ok = data => ({ code: 0, msg: 'ok', data })
const fail = err => ({ code: err.code || 'E_INTERNAL', msg: getErrorMessage(err.code, err.message), data: null })
const priceCache = {}

function cart() {
  return wx.getStorageSync('cart') || []
}

function saveCart(items) {
  wx.setStorageSync('cart', items)
}

function cartKey(goodsId, propertyValueIds = []) {
  return `${goodsId}-${[...propertyValueIds].sort((a, b) => a - b).join('_')}`
}

function buildQuery(params) {
  return Object.keys(params)
    .filter(key => params[key] !== undefined && params[key] !== null && params[key] !== '')
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(params[key])}`)
    .join('&')
}

function parseJson(value, fallback) {
  if (!value) return fallback
  if (typeof value === 'object') return value
  try { return JSON.parse(value) } catch (err) { return fallback }
}

function normalizeOrderDetailId(args) {
  const [first, second, , fourth] = args
  if (fourth !== undefined && fourth !== null && fourth !== '') return fourth
  const isId = value => typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value))
  if (isId(second) && !isId(first)) return second
  if (isId(first)) return first
  return 0
}

function parsePropertyChildIds(value) {
  return String(value || '')
    .split(',')
    .map(pair => pair.split(':')[1])
    .map(Number)
    .filter(Boolean)
}

function propertyValueIdsOf(item) {
  if (typeof item === 'string') return parsePropertyChildIds(item)
  if (Array.isArray(item)) {
    return item
      .map(entry => typeof entry === 'object' && entry !== null
        ? Number(entry.optionValueId || entry.valueId || entry.id)
        : Number(entry))
      .filter(Boolean)
  }
  if (Array.isArray(item.propertyValueIds)) {
    return item.propertyValueIds.map(Number).filter(Boolean)
  }
  if (Array.isArray(item.sku)) {
    return item.sku.map(entry => Number(entry.optionValueId || entry.valueId || entry.id)).filter(Boolean)
  }
  if (item.propertyChildIds) return parsePropertyChildIds(item.propertyChildIds)
  return []
}

function normalizeItems(payload, goodsJsonStr) {
  let source = goodsJsonStr
  if (source === undefined && payload && payload.goodsJsonStr) source = payload.goodsJsonStr
  let parsed = parseJson(source, [])
  if (!Array.isArray(parsed)) parsed = parsed && parsed.items ? parsed.items : []
  return parsed
    .map(item => ({
      goodsId: Number(item.goodsId || item.goods_id || item.id),
      qty: Number(item.number || item.qty || 1),
      propertyValueIds: propertyValueIdsOf(item)
    }))
    .filter(item => item.goodsId && item.qty > 0)
}

function normalizeAddress(payload, address) {
  const source = address || (payload && payload.curAddressData) || {}
  return {
    name: source.name || source.linkMan || CC.get('defaultReceiverName', '家具用户'),
    phone: source.phone || source.mobile || CC.get('defaultReceiverPhone', '13800000000'),
    province: source.province || source.provinceStr || '',
    city: source.city || source.cityStr || '',
    district: source.district || source.areaStr || '',
    detail: source.detail || source.address || ''
  }
}

function orderStatus(order) {
  const dict = CC.get('orderStatusDict', { CREATED: '待发货', CANCELLED: '已取消' })
  if (order.status === 'CANCELLED') return { status: 5, statusStr: dict.CANCELLED || '已取消' }
  if (order.status === 'CREATED') return { status: 1, statusStr: dict.CREATED || '待发货' }
  return { status: 1, statusStr: dict[order.status] || order.status || '待发货' }
}

function toApifmOrder(order) {
  const address = parseJson(order.addressJson, {}) || {}
  const items = order.items || []
  const goods = items.map(item => {
    const props = parseJson(item.propertySnapshotJson, []) || []
    return {
      id: item.id,
      goodsId: item.goodsId,
      goodsName: (item.goods && item.goods.name) || `商品${item.goodsId}`,
      pic: (item.goods && item.goods.pic) || '',
      number: item.qty,
      price: Number(item.price),
      propertyChildIds: props.map(prop => `${prop.name}:${prop.value}`).join(',')
    }
  })
  return {
    ...order,
    ...orderStatus(order),
    id: order.id,
    orderNumber: String(order.id),
    amount: Number(order.amount),
    amountReal: Number(order.amount),
    amountLogistics: 0,
    amountCoupons: 0,
    goodsNumber: goods.reduce((sum, item) => sum + item.number, 0),
    dateAdd: order.createdAt,
    goods: goods.map(item => ({ ...item, amountSingle: item.price })),
    logistics: {
      linkMan: address.name,
      mobile: address.phone,
      provinceStr: address.province,
      cityStr: address.city,
      areaStr: address.district,
      address: address.detail
    }
  }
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
      const query = buildQuery({
        categoryId: params.categoryId,
        page: params.page,
        pageSize: params.pageSize,
        keyword: params.name || params.keyword,
        orderBy: params.orderBy
      })
      const data = await request(`/goods${query ? `?${query}` : ''}`)
      const result = (data.list || []).map(item => ({
        id: item.id,
        name: item.name,
        characteristic: item.characteristic,
        pic: item.pic,
        price: item.price,
        minPrice: item.price,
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
      const price = Number(data.price)
      priceCache[data.id] = { price, originalPrice: Number(data.originalPrice || 0) }

      const properties = (data.properties || []).map((p, index) => ({
        id: p.id ?? index + 1,
        name: p.name,
        optionValueId: null,
        childsCurGoods: (p.values || []).map((v, valueIndex) => ({
          id: v.id ?? valueIndex + 1,
          name: v.name,
          active: false,
          hidden: false
        }))
      }))

      let combinations = [[]]
      properties.forEach(property => {
        combinations = combinations.reduce((result, prefix) => {
          property.childsCurGoods.forEach(child => result.push([...prefix, child.id]))
          return result
        }, [])
      })
      const skuList = combinations.length && combinations[0].length
        ? combinations.map(ids => ({
          propertyChildIds: ids.map((valueId, index) => `${properties[index].id}:${valueId}`).join(','),
          price,
          originalPrice: Number(data.originalPrice || 0),
          store: data.stock
        }))
        : []

      const parsedPics = parseJson(data.picsJson, []) || []
      const pics = parsedPics
        .map(item => typeof item === 'string' ? { pic: item } : item)
        .filter(item => item && item.pic)
      if (pics.length === 0 && data.pic) pics.push({ pic: data.pic })

      return ok({
        ...data,
        basicInfo: {
          ...data,
          id: data.id,
          name: data.name,
          pic: data.pic,
          characteristic: data.characteristic,
          minPrice: price,
          price,
          originalPrice: Number(data.originalPrice || 0),
          minScore: 0,
          stores: data.stock,
          minBuyNumber: 1,
          pingtuan: false,
          pingtuanPrice: price,
          shopId: null,
          videoId: null
        },
        minPrice: price,
        properties,
        skuList,
        pics,
        subPics: [],
        hasAddition: false,
        goodsAddition: [],
        reputation: []
      })
    } catch (err) { return fail(err) }
  },

  async goodsPriceV2({ goodsId, propertyChildIds }) {
    const cached = priceCache[goodsId]
    if (cached) return ok({ ...cached, score: 0 })
    try {
      const data = await request(`/goods/${goodsId}`)
      return ok({ price: Number(data.price), originalPrice: Number(data.originalPrice || 0), score: 0 })
    } catch (err) { return fail(err) }
  },

  async goodsAddition() { return ok([]) },
  async goodsFavCheck() { return ok(false) },
  async goodsReputationV2() { return ok({ result: [], total: 0 }) },
  async goodsFavPut() { return ok({}) },
  async goodsFavDelete() { return ok({}) },
  async kanjiaSet() { return ok([]) },
  async kanjiaDetail() { return ok({}) },
  async kanjiaHelpDetail() { return ok({}) },
  async kanjiaJoin() { return ok({}) },
  async kanjiaHelp() { return ok({}) },
  async pingtuanSet() { return ok({}) },
  async pingtuanOpen() { return ok({}) },
  async pingtuanList() { return ok({ result: [] }) },
  async shopSubdetail() { return ok({}) },
  async videoDetail() { return ok({}) },
  async goodsOutofstockRegistration() { return ok({}) },
  async goodsDynamicV2() { return ok({ result: CC.get('goodsDynamic', []) }) },

  async shippingCarInfo() {
    const items = cart().map(item => ({ ...item, shopId: item.shopId ?? 0, selected: item.selected !== false }))
    return ok({
      number: items.reduce((sum, item) => sum + Number(item.number || 1), 0),
      items,
      shopList: [{
        id: 0,
        name: CC.get('shopName', '家具商城'),
        goodsList: items,
        items
      }]
    })
  },

  async shippingCarInfoAddItem(token, goodsId, number = 1, propertyValueIds = []) {
    try {
      const detail = await request(`/goods/${goodsId}`)
      const items = cart()
      const ids = propertyValueIdsOf(propertyValueIds)
      const key = cartKey(goodsId, ids)
      const qty = Math.min(99, Math.max(1, Number(number) || 1))
      const existing = items.find(item => item.key === key)
      if (existing) existing.number = Math.min(99, existing.number + qty)
      else items.push({
        key,
        goodsId,
        number: qty,
        name: detail.name,
        pic: detail.pic,
        characteristic: detail.characteristic,
        price: detail.price,
        propertyValueIds: ids,
        propertyChildIds: typeof propertyValueIds === 'string' && propertyValueIds
          ? propertyValueIds
          : ids.map(id => `0:${id}`).join(','),
        selected: true
      })
      saveCart(items)
      return ok({})
    } catch (err) { return fail(err) }
  },

  async shippingCarInfoModifyNumber(token, key, number) {
    const qty = Math.min(99, Math.max(1, Number(number) || 1))
    const items = cart().map(item => item.key === key ? { ...item, number: qty } : item)
    saveCart(items)
    return ok({})
  },

  async shippingCarInfoRemoveItem(token, keys) {
    const removed = Array.isArray(keys) ? keys : String(keys || '').split(',')
    saveCart(cart().filter(item => !removed.includes(item.key)))
    return ok({})
  },

  async shippingCarInfoRemoveAll() {
    saveCart([])
    return ok({})
  },

  async shippingCartSelected(token, key, selected) {
    saveCart(cart().map(item => item.key === key ? { ...item, selected } : item))
    return ok({})
  },

  async orderCreate(token, goodsJsonStr, address, remark = '') {
    if (!wx.getStorageSync('token')) {
      if (wx.reLaunch) wx.reLaunch({ url: '/pages/login/index' })
      return fail({ code: 'E_UNAUTHORIZED', message: '请先登录' })
    }
    try {
      const payload = (goodsJsonStr && typeof goodsJsonStr === 'object') ? goodsJsonStr : {}
      const items = normalizeItems(payload, goodsJsonStr)
      const remarkText = remark || payload.remark || ''
      const data = await request('/orders/demo', {
        method: 'POST',
        needAuth: true,
        data: { items, address: normalizeAddress(payload, address), remark: remarkText }
      })
      saveCart([])
      return ok({
        id: data.orderId,
        orderId: data.orderId,
        status: 0,
        amountReal: Number(data.amount),
        score: 0,
        orderIds: [data.orderId]
      })
    } catch (err) { return fail(err) }
  },

  async orderList(token) {
    try {
      const data = await request('/orders', { needAuth: true })
      const list = (data.list || []).map(toApifmOrder)
      const goodsMap = {}
      list.forEach(order => { goodsMap[order.id] = order.goods })
      return ok({
        result: list,
        orderList: list,
        goodsMap,
        logisticsMap: {},
        userMap: {},
        total: data.total || list.length
      })
    } catch (err) { return fail(err) }
  },

  async orderDetail(...args) {
    try {
      const data = await request(`/orders/${normalizeOrderDetailId(args)}`, { needAuth: true })
      const order = toApifmOrder(data)
      return ok({ ...order, orderInfo: order })
    } catch (err) { return fail(err) }
  },

  async orderClose(token, id) {
    try {
      const data = await request(`/orders/${id}/cancel`, { method: 'POST', needAuth: true })
      return ok(data)
    } catch (err) { return fail(err) }
  },

  async defaultAddress() { return ok(null) },
  async userDetail() {
    const id = wx.getStorageSync('uid') || 0
    return ok({
      id,
      nickname: CC.get('defaultNickname', '家具用户'),
      avatar: '',
      base: { id, nick: CC.get('defaultNickname', '家具用户'), avatarUrl: '', mobile: '' }
    })
  },
  async orderStatistics() {
    return ok({ count_id_no_pay: 0, count_id_no_transfer: 0, count_id_no_confirm: 0, count_id_no_reputation: 0 })
  },
  async userAmount() { return ok({ balance: 0, freeze: 0, score: 0, growth: 0 }) },
  async cardMyList() { return ok([]) },
  async fetchShops() { return ok([]) },
  async exchangeCoupons() { return ok({}) },
  async shippingCarInfoRemoveAllV2() { return ok({}) },
  async jdvopCartInfoV2() { return ok({ items: [], number: 0 }) },
  async jdvopCartRemoveV2() { return ok({}) },
  async banners(params = {}) {
    const type = typeof params === 'string' ? params : (params.type || 'index')
    const list = CC.get('banners', [])
    return ok(list.filter(item => item.type === type && item.status !== 'OFF')
      .sort((a, b) => (a.sort || 0) - (b.sort || 0)))
  },
  async noticeList(params = {}) {
    const size = Number(params.pageSize || 10)
    const list = CC.get('notices', [])
    return ok(list.slice(0, size))
  },
  async cmsCategories() { return ok(CC.get('cmsCategories', [])) },
  async cmsPage(key) {
    const pages = {
      aboutus: { title: '关于我们', config: 'aboutContent' },
      yhxy: { title: '用户协议', config: 'serviceAgreement' },
      ysxy: { title: '隐私政策', config: 'privacyPolicy' }
    }
    const page = pages[key]
    if (!page) return ok(null)
    return ok({ info: { title: page.title, content: String(CC.get(page.config, '')) } })
  },
  async adPosition(key) {
    const name = typeof key === 'string' ? key : (key && key.key)
    const found = CC.get('adPositions', []).find(item => item.key === name)
    return ok(found || {})
  },
  async coupons() { return ok([]) },
  async payLogs() { return ok([]) },
  async orderDelivery() { return ok({}) },
  async orderReputation() { return ok({}) },
  async uploadFileV2() { return ok({ url: '' }) },
  async modifyUserInfoV2() { return ok({}) },
  async wxaQrcode() { return ok('') },
  async shopIotDevices() { return ok([]) },
  async shopIotCmds() { return ok({}) },
  async shopIotExecute() { return ok({}) },
  async wxSphGetpaymentparams() { return ok({}) },
  async shareGroupGetScore() { return ok({}) }
}

module.exports = WXAPI
