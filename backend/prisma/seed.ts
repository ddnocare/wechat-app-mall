import { PrismaClient } from '@prisma/client'
import type { CategoryInput, GoodsInput, PropertyInput } from '../src/types.js'

export interface SeedData {
  categories: CategoryInput[]
  goods: GoodsInput[]
  properties: PropertyInput[]
  config: { mallName: string; hotSearchWords: string; shareTitle: string }
}

const categoryNames = ['客厅', '卧室', '餐厅', '书房', '儿童房']
const productNames = ['沙发', '床垫', '衣柜', '餐桌', '书桌']
const propertyNames = ['尺寸', '材质', '颜色', '风格']
const propertyValues: Record<string, string[]> = {
  尺寸: ['单人位', '双人位', '三人位', '1.5m', '1.8m'],
  材质: ['实木', '布艺', '皮质', '金属'],
  颜色: ['原木色', '米白', '深灰', '胡桃木色'],
  风格: ['现代简约', '北欧', '中式', '轻奢']
}

export function buildSeedData(): SeedData {
  const categories: CategoryInput[] = categoryNames.map((name, index) => ({
    parentId: null,
    name,
    level: 1,
    sort: index + 1,
    pic: '/static/placeholder.svg',
    status: 'ON'
  }))

  const properties: PropertyInput[] = propertyNames.map((name, index) => ({
    name,
    sort: index + 1,
    values: propertyValues[name].map((value, valueIndex) => ({ name: value, sort: valueIndex + 1 }))
  }))

  const goods: GoodsInput[] = []
  for (let i = 0; i < 25; i++) {
    const base = productNames[i % productNames.length]
    goods.push({
      categoryId: (i % categoryNames.length) + 1,
      name: `${categoryNames[i % categoryNames.length]}${base} ${i + 1}`,
      characteristic: '家具商城种子数据',
      pic: '/static/placeholder.svg',
      picsJson: JSON.stringify(['/static/placeholder.svg']),
      price: 199 + i * 10,
      originalPrice: 299 + i * 10,
      stock: 20,
      status: 'ON',
      extJson: JSON.stringify([{ name: '产地', value: '佛山' }]),
      properties
    })
  }

  return {
    categories,
    goods,
    properties,
    config: {
      mallName: '家具商城',
      hotSearchWords: '沙发,床垫,衣柜,餐桌,书桌',
      shareTitle: '家具商城'
    }
  }
}

export async function seedDatabase(prismaClient: PrismaClient): Promise<void> {
  const data = buildSeedData()

  for (const [index, category] of data.categories.entries()) {
    await prismaClient.category.upsert({
      where: { id: index + 1 },
      update: category,
      create: { id: index + 1, ...category }
    })
  }

  for (const [index, goods] of data.goods.entries()) {
    const { properties, ...rest } = goods
    await prismaClient.goods.upsert({
      where: { id: index + 1 },
      update: { ...rest, categoryId: (index % categoryNames.length) + 1 },
      create: {
        ...rest,
        id: index + 1,
        categoryId: (index % categoryNames.length) + 1,
        properties: {
          create: properties.map(property => ({
            name: property.name,
            sort: property.sort,
            values: { create: property.values }
          }))
        }
      }
    })
  }

  await prismaClient.mallConfig.upsert({
    where: { key: 'mallName' },
    update: { value: data.config.mallName },
    create: { key: 'mallName', value: data.config.mallName }
  })
  await prismaClient.mallConfig.upsert({
    where: { key: 'hotSearchWords' },
    update: { value: data.config.hotSearchWords },
    create: { key: 'hotSearchWords', value: data.config.hotSearchWords }
  })
  await prismaClient.mallConfig.upsert({
    where: { key: 'shareTitle' },
    update: { value: data.config.shareTitle },
    create: { key: 'shareTitle', value: data.config.shareTitle }
  })
}
