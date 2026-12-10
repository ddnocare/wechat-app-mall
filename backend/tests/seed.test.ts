import { describe, expect, it } from 'vitest'
import { buildSeedData } from '../prisma/seed'
import { CONFIG_DEFINITIONS } from '../src/modules/config/config.definitions'

const defaults = Object.fromEntries(CONFIG_DEFINITIONS.map(item => [item.key, item.defaultValue]))

describe('buildSeedData', () => {
  const seed = buildSeedData(defaults)

  it('derives categories from configuration', () => {
    expect(seed.categories.map(c => c.name)).toEqual(['客厅', '卧室', '餐厅', '书房', '儿童房'])
    const custom = buildSeedData({ ...defaults, seedCategories: ['厨房', '阳台'] })
    expect(custom.categories.map(c => c.name)).toEqual(['厨房', '阳台'])
  })

  it('derives goods count, prices and stock from configuration', () => {
    expect(seed.goods.length).toBe(25)
    const custom = buildSeedData({ ...defaults, seedGoodsCount: 6, seedPriceBase: 500, seedPriceStep: 50, seedStock: 3 })
    expect(custom.goods.length).toBe(6)
    expect(custom.goods[0].price).toBe(500)
    expect(custom.goods[1].price).toBe(550)
    expect(custom.goods[0].stock).toBe(3)
  })

  it('derives properties from the shared property dictionary', () => {
    const names = new Set(seed.properties.map(p => p.name))
    expect([...names].sort()).toEqual(['尺寸', '材质', '颜色', '风格'])
    const custom = buildSeedData({ ...defaults, propertyDict: [{ name: '面料', sort: 1, values: [{ name: '亚麻', sort: 1 }] }] })
    expect(custom.properties.map(p => p.name)).toEqual(['面料'])
  })

  it('derives mall config values from configuration', () => {
    expect(seed.config.mallName).toBe('家具商城')
    const custom = buildSeedData({ ...defaults, mallName: '我的家具', hotSearchWords: '书桌', shareTitle: '分享' })
    expect(custom.config).toEqual({ mallName: '我的家具', hotSearchWords: '书桌', shareTitle: '分享' })
  })
})
