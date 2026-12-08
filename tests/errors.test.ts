import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const { getErrorMessage } = require('../utils/errors')

describe('error messages', () => {
  it('maps known business codes to stable copy', () => {
    expect(getErrorMessage('E_GOODS_OFFLINE')).toBe('商品已下架')
    expect(getErrorMessage('E_GOODS_NOT_FOUND')).toBe('商品不存在')
    expect(getErrorMessage('E_STOCK_INSUFFICIENT')).toBe('库存不足，请调整数量')
    expect(getErrorMessage('E_ORDER_NOT_CANCELLABLE')).toBe('该订单无法取消')
    expect(getErrorMessage('E_TOKEN_EXPIRED')).toBe('登录已过期，请重新登录')
    expect(getErrorMessage('E_NETWORK')).toBe('网络异常，请稍后重试')
  })

  it('falls back to server message or a default copy', () => {
    expect(getErrorMessage('E_UNKNOWN', '服务端返回的错误')).toBe('服务端返回的错误')
    expect(getErrorMessage('E_UNKNOWN')).toBe('请求失败，请稍后重试')
  })
})
