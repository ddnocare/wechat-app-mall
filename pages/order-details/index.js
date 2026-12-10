const WXAPI = require('apifm-wxapi')
const CONFIG = require('../../config.js')
const CC = require('../../utils/config-center.js')

Page({
  data: {
    orderId: 0,
    goodsList: [],
    customerServiceType: CONFIG.customerServiceType,
    couponDetailExpanded: false
  },

  onLoad(e) {
    this.setData({ orderId: e.id })
  },

  onShow() {
    this.orderDetail()
  },

  async orderDetail() {
    if (!this.data.orderId) return
    wx.showLoading({ title: '' })
    const res = await WXAPI.orderDetail(this.data.orderId, wx.getStorageSync('token'))
    wx.hideLoading()
    if (res.code !== 0) {
      wx.showModal({ content: res.msg, showCancel: false })
      return
    }
    this.setData({
      orderDetail: res.data,
      goodsList: res.data.goods || []
    })
  },

  wuliuDetailsTap() {
    wx.showToast({ title: '演示订单暂无物流信息', icon: 'none' })
  },

  copyAddressTap() {
    const logistics = this.data.orderDetail && this.data.orderDetail.logistics
    if (!logistics) return
    const text = [
      logistics.linkMan,
      logistics.mobile,
      logistics.provinceStr,
      logistics.cityStr,
      logistics.areaStr,
      logistics.address
    ].filter(value => value && value.trim()).join(' ')
    wx.setClipboardData({
      data: text,
      success() {
        wx.showToast({ title: '地址已复制', icon: 'success', duration: 1500 })
      }
    })
  },

  submitReputation(e) {
    if (e && e.detail && typeof e.detail.value === 'object') {
      wx.showToast({ title: '演示订单暂不支持评价', icon: 'none' })
    }
  },

  toggleCouponDetail() {
    this.setData({ couponDetailExpanded: !this.data.couponDetailExpanded })
  },

  confirmBtnTap() {
    wx.showToast({ title: '演示订单暂不支持确认收货', icon: 'none' })
  },

  shopIotCmds() {
    wx.showToast({ title: '演示订单暂无设备指令', icon: 'none' })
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
  }
})
