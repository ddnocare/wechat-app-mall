import { describe, expect, it, vi } from 'vitest'
import { createOrderService } from '../src/modules/orders/orders.service'

const repo = {
  getGoods: async (id: number) => ({ id, price: 100, stock: 5, status: 'ON', name: '沙发' }),
  getPropertyValue: async (id: number, goodsId: number) => ({ id, goodsId, property: { name: '颜色' }, name: '米白' }),
  createOrder: async (data: any) => ({ id: 1, ...data }),
  getOrder: async (id: number) => ({ id, userId: 1, status: 'CREATED' as const, amount: 100, items: [] }),
  updateOrder: async (id: number, data: any) => ({ id, ...data }),
  reduceStock: async (goodsId: number, qty: number) => ({ goodsId, qty }),
  increaseSales: async (goodsId: number, qty: number) => ({ goodsId, qty }),
  addStock: async (goodsId: number, qty: number) => ({ goodsId, qty }),
  reduceSales: async (goodsId: number, qty: number) => ({ goodsId, qty })
}

describe('order service', () => {
  it('computes amount server-side and writes snapshot', async () => {
    const order = await createOrderService(repo).create(1, {
      items: [{ goodsId: 1, qty: 2, propertyValueIds: [10] }],
      address: { name: '张三', phone: '13800138000', province: '广东', city: '佛山', district: '禅城', detail: '1号' },
      remark: ''
    })
    expect(order.amount).toBe(200)
    expect(order.status).toBe('CREATED')
  })

  it('rejects insufficient stock', async () => {
    await expect(createOrderService({ ...repo, getGoods: async () => ({ id: 1, price: 100, stock: 1, status: 'ON', name: '沙发' }) }).create(1, {
      items: [{ goodsId: 1, qty: 2, propertyValueIds: [10] }],
      address: {} as any,
      remark: ''
    })).rejects.toMatchObject({ code: 'E_STOCK_INSUFFICIENT' })
  })

  it('cancels only CREATED orders', async () => {
    await expect(createOrderService({ ...repo, getOrder: async () => ({ id: 1, userId: 2, status: 'CREATED' as const, amount: 100, items: [] }) }).cancel(1, 1)).rejects.toMatchObject({ code: 'E_ORDER_NOT_CANCELLABLE' })
  })

  it('does not partially reduce stock when a later item is short', async () => {
    const reduceStock = vi.fn(async () => ({}))
    const increaseSales = vi.fn(async () => ({}))
    const createOrder = vi.fn(async (data: any) => ({ id: 1, ...data }))
    const service = createOrderService({
      ...repo,
      getGoods: async (id: number) => ({
        id,
        price: 100,
        stock: id === 1 ? 5 : 0,
        status: 'ON',
        name: id === 1 ? '沙发' : '餐桌'
      }),
      reduceStock,
      increaseSales,
      createOrder
    })

    await expect(service.create(1, {
      items: [
        { goodsId: 1, qty: 2, propertyValueIds: [] },
        { goodsId: 2, qty: 1, propertyValueIds: [] }
      ],
      address: {} as any,
      remark: ''
    })).rejects.toMatchObject({ code: 'E_STOCK_INSUFFICIENT' })

    expect(reduceStock).not.toHaveBeenCalled()
    expect(increaseSales).not.toHaveBeenCalled()
    expect(createOrder).not.toHaveBeenCalled()
  })

  it('merges duplicate goods before validating stock', async () => {
    const reserveStock = vi.fn(async () => true)
    const createOrder = vi.fn(async (data: any) => ({ id: 1, ...data }))
    const service = createOrderService({
      ...repo,
      getGoods: async () => ({ id: 1, price: 100, stock: 4, status: 'ON', name: '沙发' }),
      reserveStock,
      createOrder
    })

    await expect(service.create(1, {
      items: [
        { goodsId: 1, qty: 2, propertyValueIds: [] },
        { goodsId: 1, qty: 3, propertyValueIds: [] }
      ],
      address: {} as any,
      remark: ''
    })).rejects.toMatchObject({ code: 'E_STOCK_INSUFFICIENT' })

    expect(reserveStock).not.toHaveBeenCalled()
    expect(createOrder).not.toHaveBeenCalled()
  })

  it('rejects when the atomic reservation fails', async () => {
    const reserveStock = vi.fn(async () => false)
    const createOrder = vi.fn(async (data: any) => ({ id: 1, ...data }))
    const service = createOrderService({ ...repo, reserveStock, createOrder })

    await expect(service.create(1, {
      items: [{ goodsId: 1, qty: 1, propertyValueIds: [] }],
      address: {} as any,
      remark: ''
    })).rejects.toMatchObject({ code: 'E_STOCK_INSUFFICIENT' })
    expect(createOrder).not.toHaveBeenCalled()
  })

  it('does not roll back when the order was not atomically cancelled', async () => {
    const cancelOrder = vi.fn(async () => false)
    const addStock = vi.fn(async () => ({}))
    const service = createOrderService({ ...repo, cancelOrder, addStock })

    await expect(service.cancel(1, 1)).rejects.toMatchObject({ code: 'E_ORDER_NOT_CANCELLABLE' })
    expect(addStock).not.toHaveBeenCalled()
  })
})
