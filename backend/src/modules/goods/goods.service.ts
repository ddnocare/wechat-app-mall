import { AppError } from '../../errors.js'
import type { GoodsInput } from '../../types.js'

export interface GoodsRepo {
  list: () => Promise<unknown[]>
  get: (id: number) => Promise<unknown | null>
  create: (input: GoodsInput) => Promise<{ id: number } & GoodsInput>
  update: (id: number, input: GoodsInput) => Promise<{ id: number } & GoodsInput>
  setStatus: (id: number, status: GoodsInput['status']) => Promise<{ id: number; status: string }>
  countOrders: (id: number) => Promise<number>
  remove: (id: number) => Promise<number>
}

export function createGoodsService(repo: GoodsRepo) {
  return {
    list: () => repo.list(),
    get: (id: number) => repo.get(id),
    async create(input: GoodsInput) {
      if (input.price <= 0) throw new AppError('E_INVALID_PRICE', '价格必须大于 0', 400)
      return repo.create(input)
    },
    update: (id: number, input: GoodsInput) => repo.update(id, input),
    setStatus: (id: number, status: GoodsInput['status']) => repo.setStatus(id, status),
    async remove(id: number) {
      const count = await repo.countOrders(id)
      if (count > 0) throw new AppError('E_GOODS_IN_USE', `该商品有 ${count} 个关联订单，无法删除`, 400)
      return repo.remove(id)
    }
  }
}
