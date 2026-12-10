import { PrismaClient } from '@prisma/client'
import type { CategoryInput, GoodsInput, PropertyInput } from '../src/types.js'
import { getMallConfig, getConfigDefinition } from '../src/modules/config/config.service.js'
import type { ConfigValue } from '../src/modules/config/config.definitions.js'

export interface SeedData {
  categories: CategoryInput[]
  goods: GoodsInput[]
  properties: PropertyInput[]
  config: { mallName: string; hotSearchWords: string; shareTitle: string }
}

type ConfigSource = Record<string, ConfigValue>

function strings(key: string, config: ConfigSource): string[] {
  const value = config[key]
  return Array.isArray(value) ? value.map(String) : []
}

function propertiesOf(config: ConfigSource): PropertyInput[] {
  const raw = config.propertyDict
  if (!Array.isArray(raw)) return []
  return raw.filter((item): item is Record<string, unknown> => !!item && typeof item === 'object' && typeof (item as any).name === 'string')
    .map(item => ({
      name: String(item.name),
      sort: Number(item.sort) || 0,
      values: Array.isArray(item.values)
        ? item.values.filter((v: any) => v && typeof v.name === 'string').map((v: any) => ({ name: String(v.name), sort: Number(v.sort) || 0 }))
        : []
    }))
}

function number(key: string, config: ConfigSource): number {
  const value = config[key]
  const n = Number(value)
  return Number.isFinite(n) ? n : Number(getConfigDefinition(key)?.defaultValue ?? 0)
}

function text(key: string, config: ConfigSource): string {
  const value = config[key]
  return value === undefined || value === null ? String(getConfigDefinition(key)?.defaultValue ?? '') : String(value)
}

export function buildSeedData(config: ConfigSource = {}): SeedData {
  const categoryNames = strings('seedCategories', config)
  const productNames = strings('seedProducts', config)
  const properties = propertiesOf({ propertyDict: config.propertyDict ?? getConfigDefinition('propertyDict')?.defaultValue })
  const picture = text('seedPicture', config)
  const origin = text('seedOrigin', config)
  const goodsCount = number('seedGoodsCount', config)
  const priceBase = number('seedPriceBase', config)
  const priceStep = number('seedPriceStep', config)
  const originalMarkup = number('seedOriginalMarkup', config)
  const stock = number('seedStock', config)
  const nameSuffix = text('seedNameSuffix', config)
  const originLabel = text('seedOriginLabel', config)
  const characteristic = text('seedCharacteristic', config)

  const categories: CategoryInput[] = categoryNames.map((name, index) => ({
    parentId: null,
    name,
    level: 1,
    sort: index + 1,
    pic: picture,
    status: 'ON'
  }))

  const goods: GoodsInput[] = []
  for (let i = 0; i < goodsCount; i++) {
    const base = productNames[i % productNames.length] || '商品'
    goods.push({
      categoryId: (i % categoryNames.length) + 1,
      name: `${categoryNames[i % categoryNames.length] || '分类'}${base} ${i + 1}${nameSuffix}`,
      characteristic,
      pic: picture,
      picsJson: JSON.stringify([picture]),
      price: priceBase + i * priceStep,
      originalPrice: priceBase + originalMarkup + i * priceStep,
      stock,
      status: 'ON',
      extJson: JSON.stringify([{ name: originLabel, value: origin }]),
      properties
    })
  }

  return {
    categories,
    goods,
    properties,
    config: {
      mallName: text('mallName', config),
      hotSearchWords: text('hotSearchWords', config),
      shareTitle: text('shareTitle', config)
    }
  }
}

export async function seedDatabase(prismaClient: PrismaClient): Promise<void> {
  const config = await getMallConfig({ findMany: () => prismaClient.mallConfig.findMany() })
  const data = buildSeedData(config)

  for (const [index, category] of data.categories.entries()) {
    await prismaClient.category.upsert({
      where: { id: index + 1 },
      update: {},
      create: { id: index + 1, ...category }
    })
  }

  for (const [index, goods] of data.goods.entries()) {
    const { properties, ...rest } = goods
    await prismaClient.goods.upsert({
      where: { id: index + 1 },
      update: {},
      create: {
        ...rest,
        id: index + 1,
        categoryId: (index % data.categories.length) + 1,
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

  // 配置只在首次初始化写入，不覆盖商家端已修改的值
  for (const [key, value] of Object.entries(data.config)) {
    await prismaClient.mallConfig.upsert({
      where: { key },
      update: {},
      create: { key, value }
    })
  }
}
