import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const read = (file: string) => readFileSync(join(__dirname, '..', file), 'utf8')

describe('page patches', () => {
  it('does not call payment APIs in checkout', () => {
    expect(read('pages/to-pay-order/index.js')).not.toMatch(/orderPay|requestPayment/)
  })

  it('uses WXAPI orderCreate for demo order', () => {
    expect(read('pages/to-pay-order/index.js')).toMatch(/WXAPI\.orderCreate/)
  })

  it('does not call coupons or assets APIs in my page', () => {
    const text = read('pages/my/index.js')
    expect(text).not.toMatch(/coupons|cardMyList|userAmount/)
  })
})
