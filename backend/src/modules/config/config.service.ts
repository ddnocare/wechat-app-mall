const defaults = {
  mallName: '家具商城',
  hotSearchWords: '沙发,床垫,衣柜,餐桌,书桌',
  shareTitle: '家具商城'
}

export async function getMallConfig(repo: { findMany: () => Promise<Array<{ key: string; value: string }>> }) {
  const rows = await repo.findMany()
  const stored = Object.fromEntries(rows.map(row => [row.key, row.value]))
  return { ...defaults, ...stored }
}
