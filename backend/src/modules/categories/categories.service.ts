import { AppError } from '../../errors.js'
import type { CategoryInput } from '../../types.js'

export interface CategoryRepo {
  list: () => Promise<Array<{ id: number; name: string; level: number }>>
  create: (input: CategoryInput) => Promise<{ id: number } & CategoryInput>
  update: (id: number, input: CategoryInput) => Promise<{ id: number } & CategoryInput>
  countGoods: (id: number) => Promise<number>
  hasChildren: (id: number) => Promise<boolean>
  remove: (id: number) => Promise<number>
}

export function createCategoryService(repo: CategoryRepo) {
  return {
    list: () => repo.list(),
    create: (input: CategoryInput) => repo.create(input),
    update: (id: number, input: CategoryInput) => repo.update(id, input),
    async remove(id: number) {
      const goodsCount = await repo.countGoods(id)
      if (goodsCount > 0) throw new AppError('E_CATEGORY_IN_USE', `该分类下还有 ${goodsCount} 个商品，无法删除`, 400)
      if (await repo.hasChildren(id)) throw new AppError('E_CATEGORY_IN_USE', '该分类下还有子分类，无法删除', 400)
      return repo.remove(id)
    }
  }
}
