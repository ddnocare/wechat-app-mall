import { describe, expect, it } from 'vitest'
import { buildSeedData } from '../prisma/seed'

describe('buildSeedData', () => {
  const seed = buildSeedData()

  it('creates the five agreed categories', () => {
    expect(seed.categories.map(c => c.name)).toEqual([
      '客厅', '卧室', '餐厅', '书房', '儿童房'
    ])
  })

  it('creates 20-30 furniture goods with all four SKU properties', () => {
    expect(seed.goods.length).toBeGreaterThanOrEqual(20)
    expect(seed.goods.length).toBeLessThanOrEqual(30)
    const names = new Set(seed.properties.map(p => p.name))
    expect([...names].sort()).toEqual(['尺寸', '材质', '颜色', '风格'])
  })

  it('writes the agreed mall defaults', () => {
    expect(seed.config.mallName).toBe('家具商城')
    expect(seed.config.hotSearchWords).toBe('沙发,床垫,衣柜,餐桌,书桌')
    expect(seed.config.shareTitle).toBe('家具商城')
  })
})
