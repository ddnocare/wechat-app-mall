import { describe, expect, it } from 'vitest'
import { createGoodsService } from '../src/modules/goods/goods.service'

const input = {
  categoryId: 1,
  name: '北欧布艺沙发',
  characteristic: '三人位',
  pic: '/static/placeholder.svg',
  picsJson: '[]',
  price: 1299,
  originalPrice: null,
  stock: 10,
  status: 'DRAFT' as const,
  extJson: null,
  properties: [{ name: '尺寸', sort: 1, values: [{ name: '三人位', sort: 1 }] }]
}

describe('goods service', () => {
  const repo = {
    list: async () => [],
    create: async (data: any) => ({ id: 1, ...data }),
    update: async (id: number, data: any) => ({ id, ...data }),
    setStatus: async (id: number, status: string) => ({ id, status }),
    countOrders: async () => 0,
    remove: async (id: number) => id,
    get: async (id: number) => null
  }

  it('creates goods with properties', async () => {
    const created = await createGoodsService(repo).create(input)
    expect(created).toMatchObject({ name: '北欧布艺沙发', status: 'DRAFT' })
  })

  it('rejects deleting goods linked to orders', async () => {
    const service = createGoodsService({ ...repo, countOrders: async () => 2 })
    await expect(service.remove(1)).rejects.toMatchObject({ code: 'E_GOODS_IN_USE' })
  })

  it('rejects non-positive price', async () => {
    await expect(createGoodsService(repo).create({ ...input, price: -1 })).rejects.toMatchObject({ code: 'E_INVALID_PRICE' })
  })
})
