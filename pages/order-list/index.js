const WXAPI = require('apifm-wxapi')
const CONFIG = require('../../config.js')
const CC = require('../../utils/config-center.js')

Page({
  data: {
    page: 1,
    customerServiceType: CONFIG.customerServiceType,
    tabIndex: 0,
    statusType: (function () {
      const dict = CC.get('orderStatusDict', { CREATED: '待发货', CANCELLED: '已取消', SHIPPED: '已发货', DONE: '已完成', UNPAID: '待付款', TO_COMMENT: '待评价' })
      return [
        { status: 9999, label: '全部' },
        { status: 0, label: dict.UNPAID || '待付款' },
        { status: 1, label: dict.CREATED || '待发货' },
        { status: 2, label: dict.SHIPPED || '待收货' },
        { status: 3, label: dict.TO_COMMENT || '待评价' }
      ]
    })(),
    status: 9999,
    badges: [0, 0, 0, 0, 0],
    orderList: null,
    goodsMap: {},
    logisticsMap: {},
    userMap: {},
    sphpay_open: ''
  },

  statusTap(e) {
    const index = e.detail.index
    this.setData({
      page: 1,
      status: this.data.statusType[index].status,
      tabIndex: index
    })
    this.orderList()
  },

  cancelOrderTap(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确定要取消该订单吗？',
      success: res => {
        if (!res.confirm) return
        WXAPI.orderClose(wx.getStorageSync('token'), id).then(result => {
          if (result.code === 0) {
            this.setData({ page: 1 })
            this.orderList()
          } else {
            wx.showToast({ title: result.msg, icon: 'none' })
          }
        })
      }
    })
  },

  refundApply() {
    wx.showToast({ title: '演示订单暂不支持售后', icon: 'none' })
  },

  toPayTap() {
    wx.showToast({ title: '演示订单无需支付', icon: 'none' })
  },

  wxSphGetpaymentparams() {
    wx.showToast({ title: '演示订单无需支付', icon: 'none' })
  },

  paymentOk() {
    this.setData({ paymentShow: false })
    wx.redirectTo({ url: '/pages/order-list/index' })
  },

  paymentCancel() {
    this.setData({ paymentShow: false })
  },

  goOrderDetail(e) {
    const item = e.currentTarget.dataset.item
    wx.navigateTo({ url: '/pages/order-details/index?id=' + item.id })
  },

  rebuyOrder() {
    wx.showToast({ title: '演示版暂不支持一键复购', icon: 'none' })
  },

  customerService() {
    wx.openCustomerServiceChat({
      extInfo: { url: CC.get('customerServiceChatUrl', wx.getStorageSync('customerServiceChatUrl')) },
      corpId: CC.get('customerServiceChatCorpId', wx.getStorageSync('customerServiceChatCorpId')),
      showMessageCard: true,
      success() {},
      fail() {
        wx.showToast({ title: '客服暂不可用', icon: 'none' })
      }
    })
  },

  onLoad(options) {
    if (options && options.type !== undefined) {
      const index = this.data.statusType.findIndex(item => item.status == options.type)
      if (index >= 0) {
        this.setData({ status: this.data.statusType[index].status, tabIndex: index })
      } else {
        this.setData({ hasRefund: true })
      }
    }
    this.orderList()
  },

  onShow() {},

  onPullDownRefresh() {
    this.setData({ page: 1 })
    this.orderList().then(() => wx.stopPullDownRefresh())
  },

  onReachBottom() {
    this.setData({ page: this.data.page + 1 })
    this.orderList()
  },

  async orderList() {
    wx.showLoading({ title: '' })
    const res = await WXAPI.orderList(wx.getStorageSync('token'))
    wx.hideLoading()
    if (res.code !== 0) {
      if (this.data.page === 1) this.setData({ orderList: null, goodsMap: {}, userMap: {} })
      return
    }
    let list = res.data.orderList || []
    if (this.data.status !== 9999) {
      list = list.filter(order => order.status === this.data.status)
    }
    if (list.length === 0 && this.data.page > 1) {
      wx.showToast({ title: '没有更多了', icon: 'none' })
      return
    }
    this.setData({
      orderList: this.data.page === 1 ? list : (this.data.orderList || []).concat(list),
      goodsMap: res.data.goodsMap || {},
      logisticsMap: res.data.logisticsMap || {},
      userMap: res.data.userMap || {}
    })
  }
})
