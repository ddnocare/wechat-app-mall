import { describe, expect, it } from 'vitest'
import { getMallConfig, getConfigDefinitions } from '../src/modules/config/config.service'
import { CONFIG_DEFINITIONS } from '../src/modules/config/config.definitions'

describe('getMallConfig', () => {
  it('returns defaults for every registered key', async () => {
    const result = await getMallConfig({ findMany: async () => [] })
    for (const def of CONFIG_DEFINITIONS) expect(result[def.key]).toEqual(def.defaultValue)
  })

  it('returns stored values', async () => {
    const result = await getMallConfig({ findMany: async () => [{ key: 'mallName', value: '我的家具' }] })
    expect(result.mallName).toBe('我的家具')
  })

  it('parses JSON and boolean config values', async () => {
    const result = await getMallConfig({
      findMany: async () => [
        { key: 'refundReasons', value: JSON.stringify(['退款', '换货']) },
        { key: 'bindSeller', value: 'true' }
      ]
    })
    expect(result.refundReasons).toEqual(['退款', '换货'])
    expect(result.bindSeller).toBe(true)
  })

  it('exposes definitions without leaking default values', () => {
    const defs = getConfigDefinitions()
    expect(defs.length).toBeGreaterThan(20)
    expect(defs.some(item => item.key === 'propertyDict')).toBe(true)
    expect(defs.every(item => !('defaultValue' in item))).toBe(true)
  })
})
