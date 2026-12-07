import { AppError } from '../../errors.js'
import type { OrderStatus } from '../../types.js'

interface GoodsRow { id: number; price: number; stock: number; status: string; name: string }
interface PropertyRow { id: number; goodsId: number; name: string; property: { name: string } }
interface OrderRow { id: number; userId: number; status: OrderStatus; amount: number; items: Array<{ goodsId: number; qty: number }> }

export interface OrderRepo {
  getGoods: (id: number) => Promise<GoodsRow | null>
  getPropertyValue: (id: number, goodsId: number) => Promise<PropertyRow | null>
  createOrder: (data: unknown) => Promise<{ id: number; status: OrderStatus; amount: number }>
  getOrder: (id: number) => Promise<OrderRow | null>
  updateOrder: (id: number, data: { status: OrderStatus }) => Promise<unknown>
  reduceStock: (goodsId: number, qty: number) => Promise<unknown>
  increaseSales: (goodsId: number, qty: number) => Promise<unknown>
  addStock: (goodsId: number, qty: number) => Promise<unknown>
  reduceSales: (goodsId: number, qty: number) => Promise<unknown>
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
      const snapshots: Array<{ goodsId: number; qty: number; price: number; propertySnapshotJson: string }> = []
      let amount = 0
      for (const item of input.items) {
        const goods = await repo.getGoods(item.goodsId)
        if (!goods || goods.status !== 'ON') throw new AppError('E_GOODS_OFFLINE', '部分商品已下架，请刷新购物车', 400)
        if (goods.stock < item.qty) throw new AppError('E_STOCK_INSUFFICIENT', '库存不足，请调整数量', 400)
        const props = []
        for (const valueId of item.propertyValueIds) {
          const value = await repo.getPropertyValue(valueId, item.goodsId)
          if (!value) throw new AppError('E_PROPERTY_MISMATCH', '商品规格已变化，请重新选择', 400)
          props.push({ name: value.property.name, value: value.name })
        }
        const price = Number(goods.price)
        amount += price * item.qty
        snapshots.push({ goodsId: item.goodsId, qty: item.qty, price, propertySnapshotJson: JSON.stringify(props) })
        await repo.reduceStock(item.goodsId, item.qty)
        await repo.increaseSales(item.goodsId, item.qty)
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
      await repo.updateOrder(orderId, { status: 'CANCELLED' })
      for (const item of order.items) {
        await repo.addStock(item.goodsId, item.qty)
        await repo.reduceSales(item.goodsId, item.qty)
      }
      return { orderId, status: 'CANCELLED' as OrderStatus }
    }
  }
}
