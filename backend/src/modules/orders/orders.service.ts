import { AppError } from '../../errors.js'
import type { OrderStatus } from '../../types.js'

export interface OrderRepo {
  getGoods: (id: number) => Promise<any | null>
  getPropertyValue: (id: number, goodsId: number) => Promise<any | null>
  createOrder: (data: any) => Promise<any>
  getOrder: (id: number) => Promise<any | null>
  updateOrder: (id: number, data: any) => Promise<any>
  reduceStock: (goodsId: number, qty: number) => Promise<any>
  increaseSales: (goodsId: number, qty: number) => Promise<any>
  addStock: (goodsId: number, qty: number) => Promise<any>
  reduceSales: (goodsId: number, qty: number) => Promise<any>
  reserveStock?: (goodsId: number, qty: number) => Promise<boolean>
  cancelOrder?: (orderId: number, userId: number) => Promise<boolean>
}

export function createOrderService(repo: OrderRepo) {
  return {
    async create(
      userId: number,
      input: {
        items: Array<{ goodsId: number; qty: number; propertyValueIds: number[] }>
        address: { name: string; phone: string; province: string; city: string; district: string; detail: string }
        remark: string
      }
    ) {
      const merged = new Map<number, { goodsId: number; qty: number; propertyValueIds: number[] }>()
      for (const item of input.items) {
        const existing = merged.get(item.goodsId)
        if (existing) {
          existing.qty += item.qty
          existing.propertyValueIds = Array.from(new Set([...existing.propertyValueIds, ...item.propertyValueIds]))
        } else {
          merged.set(item.goodsId, { ...item, propertyValueIds: [...item.propertyValueIds] })
        }
      }

      const validated: Array<{
        item: { goodsId: number; qty: number; propertyValueIds: number[] }
        goods: any
        props: Array<{ name: string; value: string }>
      }> = []
      for (const item of merged.values()) {
        const goods = await repo.getGoods(item.goodsId)
        if (!goods || goods.status !== 'ON') throw new AppError('E_GOODS_OFFLINE', '部分商品已下架，请刷新购物车', 400)
        if (goods.stock < item.qty) throw new AppError('E_STOCK_INSUFFICIENT', '库存不足，请调整数量', 400)
        const props: Array<{ name: string; value: string }> = []
        for (const valueId of item.propertyValueIds) {
          const value = await repo.getPropertyValue(valueId, item.goodsId)
          if (!value) throw new AppError('E_PROPERTY_MISMATCH', '商品规格已变化，请重新选择', 400)
          props.push({ name: value.property.name, value: value.name })
        }
        validated.push({ item, goods, props })
      }

      const snapshots: Array<{ goodsId: number; qty: number; price: number; propertySnapshotJson: string }> = []
      let amount = 0
      for (const { item, goods, props } of validated) {
        const price = Number(goods.price)
        amount += price * item.qty
        snapshots.push({ goodsId: item.goodsId, qty: item.qty, price, propertySnapshotJson: JSON.stringify(props) })
        if (repo.reserveStock) {
          const reserved = await repo.reserveStock(item.goodsId, item.qty)
          if (!reserved) throw new AppError('E_STOCK_INSUFFICIENT', '库存不足，请调整数量', 400)
        } else {
          await repo.reduceStock(item.goodsId, item.qty)
          await repo.increaseSales(item.goodsId, item.qty)
        }
      }
      return repo.createOrder({
        userId,
        status: 'CREATED' as OrderStatus,
        amount,
        addressJson: JSON.stringify(input.address),
        remark: input.remark,
        items: snapshots
      })
    },
    async cancel(orderId: number, userId: number) {
      const order = await repo.getOrder(orderId)
      if (!order || order.userId !== userId || order.status !== 'CREATED') {
        throw new AppError('E_ORDER_NOT_CANCELLABLE', '该订单无法取消', 400)
      }
      if (repo.cancelOrder) {
        const cancelled = await repo.cancelOrder(orderId, userId)
        if (!cancelled) throw new AppError('E_ORDER_NOT_CANCELLABLE', '该订单无法取消', 400)
      } else {
        await repo.updateOrder(orderId, { status: 'CANCELLED' })
      }
      for (const item of order.items) {
        await repo.addStock(item.goodsId, item.qty)
        await repo.reduceSales(item.goodsId, item.qty)
      }
      return { orderId, status: 'CANCELLED' as OrderStatus }
    }
  }
}
