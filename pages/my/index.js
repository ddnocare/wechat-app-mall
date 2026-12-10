const WXAPI = require('apifm-wxapi')
const AUTH = require('../../utils/auth')
const TOOLS = require('../../utils/tools.js')
const CONFIG = require('../../config.js')
const CC = require('../../utils/config-center.js')

Page({
  data: {
    balance: 0,
    freeze: 0,
    score: 0,
    growth: 0,
    score_sign_continuous: 0,
    rechargeOpen: false,
    count_id_no_confirm: 0,
    count_id_no_pay: 0,
    count_id_no_reputation: 0,
    count_id_no_transfer: 0,
    nick: undefined,
    cardsExpanded: false,
    myCards: [],
    apiUserInfoMap: { base: {} },
    vipLevelConfig: CC.get('vipLevels', {
      1: { icon: '🥇', name: '黄金会员' },
      2: { icon: '💎', name: '白金会员' },
      3: { icon: '💠', name: '钻石会员' },
      4: { icon: '👑', name: '至尊会员' },
      5: { icon: '🔱', name: '皇冠会员' }
    })
  },

  onLoad() {
    this.readConfigVal()
    getApp().configLoadOK = () => this.readConfigVal()
  },

  onShow() {
    AUTH.checkHasLogined().then(logined => {
      if (logined) {
        this.getUserApiInfo()
        TOOLS.showTabBarBadge()
      } else {
        getApp().loginOK = () => {
          this.getUserApiInfo()
          TOOLS.showTabBarBadge()
        }
      }
    })
  },

  readConfigVal() {
    this.setData({ customerServiceType: CC.get('customerServiceType', CONFIG.customerServiceType) })
  },

  async getUserApiInfo() {
    const res = await WXAPI.userDetail()
    if (res.code !== 0) return
    this.setData({
      apiUserInfoMap: res.data,
      nick: res.data.base.nick
    })
  },

  handleOrderCount(count) {
    return count > 99 ? '99+' : count
  },

  goAsset() {
    wx.showToast({ title: '演示版暂未开放资产', icon: 'none' })
  },

  goScore() {
    wx.showToast({ title: '演示版暂未开放积分', icon: 'none' })
  },

  gogrowth() {
    wx.showToast({ title: '演示版暂未开放成长值', icon: 'none' })
  },

  goOrder(e) {
    wx.navigateTo({ url: '/pages/order-list/index?type=' + e.currentTarget.dataset.type })
  },

  scanOrderCode() {
    wx.showToast({ title: '演示版暂不支持扫码核销', icon: 'none' })
  },

  editNick() {
    this.setData({ nickShow: true })
  },

  _editNick() {
    wx.showToast({ title: '演示版暂不支持修改昵称', icon: 'none' })
    this.hideNickModal()
  },

  hideNickModal() {
    this.setData({ nickShow: false })
  },

  toggleCards() {
    this.setData({ cardsExpanded: !this.data.cardsExpanded })
  },

  goUserCode() {
    wx.showToast({ title: '演示版暂不支持用户码', icon: 'none' })
  },

  customerService() {
    wx.openCustomerServiceChat({
      extInfo: { url: CC.get('customerServiceChatUrl', wx.getStorageSync('customerServiceChatUrl')) },
      corpId: CC.get('customerServiceChatCorpId', wx.getStorageSync('customerServiceChatCorpId')),
      success() {},
      fail() {
        wx.showToast({ title: '客服暂不可用', icon: 'none' })
      }
    })
  },

  copyUid() {
    const id = this.data.apiUserInfoMap.base.id || ''
    wx.setClipboardData({ data: String(id) })
  },

  login() {
    wx.navigateTo({ url: '/pages/login/index' })
  }
})
