import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const WXAPI = require('../utils/wxapi')
const read = (file: string) => readFileSync(join(__dirname, '..', file), 'utf8')

describe('C-end home catalog', () => {
  beforeEach(() => {
    vi.stubGlobal('wx', {
      getStorageSync: vi.fn(() => ''),
      setStorageSync: vi.fn(),
      request: vi.fn(({ success }) => success({
        data: {
          code: 0,
          message: 'ok',
          data: { list: [{ id: 1, name: '实木沙发', price: 1299, originalPrice: 1999, pic: '/a.png' }], total: 1 }
        }
      }))
    })
  })

  it('exposes minPrice so the home list does not render goods as free', async () => {
    const res = await WXAPI.goodsv2({})
    expect(res.data.result[0]).toMatchObject({ minPrice: 1299, originalPrice: 1999 })
  })

  it('renders an empty state when no goods are available', () => {
    const wxml = read('pages/index/index.wxml')
    expect(wxml).toMatch(/goods\.length\s*===\s*0/)
    expect(wxml).toContain('暂无上架商品')
  })

  it('groups categories by level and parent id', () => {
    const js = read('pages/category/category.js')
    expect(js).toMatch(/ele\.level\s*==\s*1/)
    expect(js).toMatch(/p\.id\s*==\s*ele\.pid/)
  })
})
