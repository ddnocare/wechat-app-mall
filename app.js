const WXAPI = require('apifm-wxapi')
const CONFIG = require('./config.js')
const AUTH = require('./utils/auth')

App({
  globalData: {
    isConnected: true,
    apiUserInfoMap: { base: {} },
    configLoadOKCallbacks: []
  },

  onLaunch() {
    WXAPI.queryConfigBatch()
      .then(res => {
        if (res.code === 0 && Array.isArray(res.data)) {
          const config = {}
          res.data.forEach(item => {
            wx.setStorageSync(item.key, item.value)
            config[item.key] = item.value
          })
          wx.setStorageSync('lb_config_center', config)
        }
        this.onConfigLoaded()
      })
      .catch(() => this.onConfigLoaded())

    this.initSystemInfo()
    this.checkUpdate()
  },

  onShow() {
    AUTH.checkHasLogined()
      .then(logined => logined ? { code: 0 } : AUTH.login())
      .then(result => {
        if (result && result.code !== 0) throw result
        return this.getUserApiInfo()
      })
      .then(() => this.notifyLoginOK())
      .catch(err => {
        if (err && err.msg) wx.showToast({ title: err.msg, icon: 'none' })
      })
  },

  initSystemInfo() {
    const menuButtonObject = wx.getMenuButtonBoundingClientRect
      ? wx.getMenuButtonBoundingClientRect()
      : { top: 0, height: 0 }
    wx.getSystemInfo({
      success: res => {
        const statusBarHeight = res.statusBarHeight || 0
        this.globalData.navHeight = statusBarHeight + menuButtonObject.height + (menuButtonObject.top - statusBarHeight) * 2
        this.globalData.navTop = menuButtonObject.top
        this.globalData.windowHeight = res.windowHeight
        this.globalData.menuButtonObject = menuButtonObject
      },
      fail() {}
    })

    wx.getNetworkType({
      success: res => {
        this.globalData.isConnected = res.networkType !== 'none'
        if (res.networkType === 'none') {
          wx.showToast({ title: '当前无网络', icon: 'loading', duration: 2000 })
        }
      }
    })

    if (wx.onNetworkStatusChange) {
      wx.onNetworkStatusChange(res => {
        this.globalData.isConnected = !!res.isConnected
        if (!res.isConnected) {
          wx.showToast({ title: '网络已断开', icon: 'loading', duration: 2000 })
        } else {
          wx.hideToast()
        }
      })
    }
  },

  checkUpdate() {
    if (!wx.getUpdateManager) return
    const updateManager = wx.getUpdateManager()
    updateManager.onUpdateReady(() => {
      wx.showModal({
        title: '更新提示',
        content: '新版本已经准备好，是否重启应用？',
        success(res) {
          if (res.confirm) updateManager.applyUpdate()
        }
      })
    })
  },

  onConfigLoaded() {
    const callbacks = this.globalData.configLoadOKCallbacks || []
    this.globalData.configLoadOKCallbacks = []
    callbacks.forEach(callback => {
      if (typeof callback === 'function') callback()
    })
    if (typeof this.configLoadOK === 'function') this.configLoadOK()
  },

  notifyLoginOK() {
    if (typeof this.loginOK === 'function') this.loginOK()
  },

  async getUserApiInfo() {
    const res = await WXAPI.userDetail(wx.getStorageSync('token'))
    if (res.code !== 0) return
    const data = res.data || {}
    this.globalData.apiUserInfoMap = {
      ...data,
      base: {
        ...(data.base || {}),
        id: data.id,
        nick: data.nickname || data.nick,
        avatarUrl: data.avatar || data.avatarUrl
      }
    }
  },

  initNickAvatarUrlPOP() {}
})
