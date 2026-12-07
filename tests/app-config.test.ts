import { createRequire } from 'node:module'
import { describe, expect, it } from 'vitest'

const require = createRequire(import.meta.url)
const appJson = require('../app.json')

describe('app config', () => {
  it('uses index as first page and keeps four tabs', () => {
    expect(appJson.pages[0]).toBe('pages/index/index')
    expect(appJson.tabBar.list.map((item: any) => item.pagePath)).toEqual([
      'pages/index/index',
      'pages/category/category',
      'pages/shop-cart/index',
      'pages/my/index'
    ])
  })

  it('does not register unsupported subpackages', () => {
    expect(appJson.subpackages || []).toEqual([])
  })

  it('does not register coupon or start pages', () => {
    expect(appJson.pages).not.toContain('pages/coupons/index')
    expect(appJson.pages).not.toContain('pages/start/start')
  })
})
