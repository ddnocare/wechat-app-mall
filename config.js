const CC = require('./utils/config-center.js')

const local = {
  apiBaseUrl: 'http://localhost:3000/api/v1',
  version: '8.4.0-furniture-local',
  note: '家具商城本地展示验证版',
  bindSeller: false,
  customerServiceType: 'NONE',
  openIdAutoRegister: true,
  categorySecondPos: 0,
  couponUseMultiple: false,
  openNickAvatarUrlPOP: false
}

const CONFIG = { apiBaseUrl: local.apiBaseUrl, version: local.version, note: local.note }
for (const key of ['bindSeller', 'customerServiceType', 'openIdAutoRegister', 'categorySecondPos', 'couponUseMultiple', 'openNickAvatarUrlPOP']) {
  Object.defineProperty(CONFIG, key, {
    enumerable: true,
    get() { return CC.get(key, local[key]) }
  })
}

module.exports = CONFIG
