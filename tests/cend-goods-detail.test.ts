import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const WXAPI = require('../utils/wxapi')
const read = (file: string) => readFileSync(join(__dirname, '..', file), 'utf8')

describe('C-end goods detail', () => {
  beforeEach(() => {
    vi.stubGlobal('wx', {
      getStorageSync: vi.fn(() => ''),
      setStorageSync: vi.fn(),
      request: vi.fn(({ success }) => success({
        data: {
          code: 0,
          message: 'ok',
          data: {
            id: 1,
            name: '实木沙发',
            price: 1299,
            originalPrice: 1999,
            stock: 5,
            pic: '/a.png',
            properties: [{ name: '颜色', values: [{ name: '胡桃木' }, { name: '原木色' }] }]
          }
        }
      }))
    })
  })

  it('shapes basicInfo, spec children and sku list for the detail page', async () => {
    const res = await WXAPI.goodsDetailV2({ id: 1 })
    expect(res.data.basicInfo).toMatchObject({ id: 1, minPrice: 1299, stores: 5 })
    expect(res.data.properties[0].childsCurGoods).toHaveLength(2)
    expect(res.data.skuList[0].propertyChildIds).toBe('1:1')
  })

  it('prices a selected sku locally', async () => {
    const res = await WXAPI.goodsPriceV2({ goodsId: 1, propertyChildIds: '1:1' })
    expect(res.data.price).toBe(1299)
  })

  it('shows the server message when the goods detail request fails', () => {
    const js = read('pages/goods-details/index.js')
    expect(js).toMatch(/goodsDetailRes\.code\s*!=\s*0/)
    expect(js).toMatch(/goodsDetailRes\.msg/)
  })
})
