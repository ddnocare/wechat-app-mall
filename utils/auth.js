const { request } = require('./request')

function wxaCode() {
  return new Promise(resolve => {
    wx.login({
      success: res => resolve(res.code),
      fail: () => resolve('')
    })
  })
}

async function login() {
  const code = await wxaCode()
  if (!code) return { code: 'E_WECHAT_CODE_INVALID', msg: '获取登录码失败', data: null }
  try {
    const data = await request('/auth/wechat-login', { method: 'POST', data: { code } })
    wx.setStorageSync('token', data.token)
    wx.setStorageSync('uid', data.userInfo.id)
    wx.setStorageSync('openid', data.userInfo.openid)
    return { code: 0, msg: 'ok', data }
  } catch (err) {
    return { code: err.code || 'E_LOGIN_FAILED', msg: err.message, data: null }
  }
}

async function checkHasLogined() {
  const token = wx.getStorageSync('token')
  if (!token) return false
  try {
    await request('/auth/me', { needAuth: true })
    return true
  } catch (err) {
    wx.removeStorageSync('token')
    return false
  }
}

const authorize = login
const login20241025 = login

function loginOut() {
  wx.removeStorageSync('token')
  wx.removeStorageSync('uid')
  wx.removeStorageSync('openid')
}

async function checkAndAuthorize(page) {
  const logined = await checkHasLogined()
  if (!logined) await login()
  if (page && typeof page.onShow === 'function') page.onShow()
}

async function bindSeller() { return }

module.exports = {
  wxaCode,
  login,
  authorize,
  login20241025,
  checkHasLogined,
  loginOut,
  checkAndAuthorize,
  bindSeller
}
