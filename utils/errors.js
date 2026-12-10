const ERROR_MESSAGES = {
  E_WECHAT_CODE_INVALID: '登录失败，请重试',
  E_USER_DISABLED: '账号已停用，请联系客服',
  E_USER_NOT_FOUND: '账号不存在',
  E_UNAUTHORIZED: '请先登录',
  E_TOKEN_EXPIRED: '登录已过期，请重新登录',
  E_GOODS_NOT_FOUND: '商品不存在',
  E_GOODS_OFFLINE: '商品已下架',
  E_STOCK_INSUFFICIENT: '库存不足，请调整数量',
  E_PROPERTY_MISMATCH: '商品规格已变化，请重新选择',
  E_ORDER_NOT_FOUND: '订单不存在',
  E_ORDER_NOT_CANCELLABLE: '该订单无法取消',
  E_UPLOAD_FAILED: '图片上传失败，请检查格式和大小',
  E_CATEGORY_IN_USE: '该分类下还有商品，无法删除',
  E_GOODS_IN_USE: '该商品有关联订单，无法删除',
  E_ADMIN_NOT_FOUND: '账号或密码错误',
  E_BAD_CREDENTIAL: '账号或密码错误',
  E_ADMIN_DISABLED: '账号已停用，请联系管理员',
  E_ADMIN_LOCKED: '尝试次数过多，请 15 分钟后再试',
  E_ADMIN_FORBIDDEN: '无权限操作',
  E_DB_DUPLICATE: '数据已存在',
  E_VALIDATION: '请求参数有误',
  E_NOT_FOUND: '数据不存在',
  E_CONFIG_INVALID: '配置数据有误',
  E_CONFIG_KEY_UNKNOWN: '未知配置项',
  E_INTERNAL: '服务器内部错误',
  E_NETWORK: '网络异常，请稍后重试'
}

function getErrorMessage(code, fallback) {
  return ERROR_MESSAGES[code] || fallback || '请求失败，请稍后重试'
}

module.exports = { ERROR_MESSAGES, getErrorMessage }
