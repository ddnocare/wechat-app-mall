import { describe, expect, it } from 'vitest'
import { createCategoryService } from '../src/modules/categories/categories.service'

describe('category service', () => {
  const repo = {
    list: async () => [{ id: 1, name: '客厅', level: 1 }],
    create: async (input: any) => ({ id: 2, ...input }),
    update: async (id: number, input: any) => ({ id, ...input }),
    countGoods: async () => 0,
    remove: async (id: number) => id,
    hasChildren: async () => false
  }

  it('lists categories', async () => {
    const service = createCategoryService(repo)
    expect((await service.list()).length).toBe(1)
  })

  it('rejects deleting a category with goods', async () => {
    const service = createCategoryService({ ...repo, countGoods: async () => 3 })
    await expect(service.remove(1)).rejects.toMatchObject({ code: 'E_CATEGORY_IN_USE' })
  })

  it('creates a category with ON status', async () => {
    const service = createCategoryService(repo)
    const created = await service.create({ parentId: null, name: '厨房', level: 1, sort: 6, pic: null, status: 'ON' })
    expect(created).toMatchObject({ name: '厨房', status: 'ON' })
  })
})
