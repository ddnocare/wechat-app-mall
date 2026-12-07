const CONFIG = require('../config.js')

function request(path, options = {}) {
  const { method = 'GET', data = {}, needAuth = false } = options
  return new Promise((resolve, reject) => {
    const header = { 'Content-Type': 'application/json' }
    const token = wx.getStorageSync('token')
    if (needAuth && token) header.Authorization = `Bearer ${token}`

    wx.request({
      url: `${CONFIG.apiBaseUrl}${path}`,
      method,
      data,
      header,
      success(res) {
        const body = res.data || {}
        if (body.code === 0) return resolve(body.data)
        const err = new Error(body.message || '请求失败')
        err.code = body.code
        err.response = body
        reject(err)
      },
      fail(err) {
        const error = new Error('网络异常，请稍后重试')
        error.code = 'E_NETWORK'
        error.raw = err
        reject(error)
      }
    })
  })
}

module.exports = { request }
