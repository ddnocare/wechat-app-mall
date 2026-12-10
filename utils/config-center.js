const KEY = 'lb_config_center'
const LEGACY_ALIASES = { share_profile: 'shareTitle', hot_search_words: 'hotSearchWords' }

function all() {
  try { return wx.getStorageSync(KEY) || {} } catch (err) { return {} }
}

function get(key, fallback) {
  const config = all()
  const configKey = LEGACY_ALIASES[key] || key
  if (Object.prototype.hasOwnProperty.call(config, configKey)) return config[configKey]
  try {
    const legacy = wx.getStorageSync(key)
    if (legacy !== '' && legacy !== undefined && legacy !== null) return legacy
  } catch (err) {}
  return fallback
}

// 注册配置加载回调；配置已加载时立即执行，配置到达后再次执行。
// 页面卸载后自动跳过，避免对已销毁页面 setData。
function refresh(page, apply) {
  if (typeof apply !== 'function') return
  const wrapper = function () {
    if (page && page.__configUnloaded) return
    apply(get)
  }
  try { wrapper() } catch (err) {}
  try {
    const app = getApp()
    if (!app) return
    app.globalData = app.globalData || {}
    const callbacks = app.globalData.configLoadOKCallbacks || []
    callbacks.push(wrapper)
    app.globalData.configLoadOKCallbacks = callbacks
  } catch (err) {}
}

function unload(page) {
  if (page) page.__configUnloaded = true
}

module.exports = { all, get, refresh, unload }
