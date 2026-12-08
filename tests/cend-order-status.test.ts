import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const WXAPI = require('../utils/wxapi')
const read = (file: string) => readFileSync(join(__dirname, '..', file), 'utf8')

describe('C-end order status', () => {
  beforeEach(() => {
    vi.stubGlobal('wx', {
      getStorageSync: vi.fn(() => 'token'),
      setStorageSync: vi.fn(),
      request: vi.fn(({ success }) => success({
        data: {
          code: 0,
          message: 'ok',
          data: {
            total: 2,
            list: [
              { id: 1, status: 'CREATED', amount: 1299, createdAt: '2026-12-08', items: [] },
              { id: 2, status: 'CANCELLED', amount: 899, createdAt: '2026-12-08', items: [] }
            ]
          }
        }
      }))
    })
  })

  it('maps backend order statuses to customer-facing labels', async () => {
    const res = await WXAPI.orderList('token')
    expect(res.data.orderList.map((order: any) => [order.status, order.statusStr])).toEqual([
      [1, '待发货'],
      [5, '已取消']
    ])
  })

  it('renders a cancelled icon on the order detail page', () => {
    const wxml = read('pages/order-details/index.wxml')
    expect(wxml).toMatch(/status\s*==\s*5/)
  })
})
