import { describe, expect, it } from 'vitest'
import { getMallConfig } from '../src/modules/config/config.service'

describe('getMallConfig', () => {
  it('returns defaults for empty keys', async () => {
    const result = await getMallConfig({ findMany: async () => [] })
    expect(result).toEqual({
      mallName: '家具商城',
      hotSearchWords: '沙发,床垫,衣柜,餐桌,书桌',
      shareTitle: '家具商城'
    })
  })

  it('returns stored values', async () => {
    const result = await getMallConfig({ findMany: async () => [{ key: 'mallName', value: '我的家具' }] })
    expect(result.mallName).toBe('我的家具')
  })
})
