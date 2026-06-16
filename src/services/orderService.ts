import { v4 as uuidv4 } from 'uuid';
import { store } from '../store/dataStore';
import { inventoryService } from './inventoryService';
import { OrderStateMachine } from './orderStateMachine';
import { Order, OrderStatus, OrderItem } from '../models/types';

const ORDER_PAYMENT_TIMEOUT_MS = 30 * 60 * 1000;

export class OrderService {
  private validateOrderItems(items: OrderItem[]): void {
    for (const item of items) {
      if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
        throw new Error(`参数错误: 商品[${item.skuId || '未知'}]数量必须为正整数`);
      }
      if (item.unitPrice < 0) {
        throw new Error(`参数错误: 商品[${item.skuId || '未知'}]单价不能为负数`);
      }
    }
  }

  async createOrder(userId: string, items: OrderItem[]): Promise<Order> {
    this.validateOrderItems(items);
    const totalAmount = items.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);

    const reserveResult = await inventoryService.reserveStock(items);
    if (!reserveResult.success) {
      throw new Error(`库存预占失败, SKU: ${reserveResult.failedSku} 库存不足`);
    }

    const order: Order = {
      orderId: uuidv4(),
      userId,
      items,
      totalAmount,
      status: OrderStatus.PENDING_PAYMENT,
      createdAt: new Date(),
      expireAt: new Date(Date.now() + ORDER_PAYMENT_TIMEOUT_MS),
    };

    store.saveOrder(order);
    return order;
  }

  getOrder(orderId: string): Order | undefined {
    return store.getOrder(orderId);
  }

  getOrdersByUser(userId: string): Order[] {
    return store.getOrdersByUser(userId);
  }

  payOrder(orderId: string): { paymentUrl: string; transactionId: string } {
    const order = store.getOrder(orderId);
    if (!order) {
      throw new Error('订单不存在');
    }
    if (order.status !== OrderStatus.PENDING_PAYMENT) {
      throw new Error(`订单状态不正确，当前状态: ${order.status}，仅待付款订单可支付`);
    }
    if (order.expireAt < new Date()) {
      throw new Error('订单已超时，无法支付');
    }

    const transactionId = `TXN-${uuidv4()}`;
    const paymentUrl = `https://payment-sandbox.example.com/pay?orderId=${orderId}&txnId=${transactionId}&amount=${order.totalAmount}`;

    order.paymentTransactionId = transactionId;
    store.saveOrder(order);

    return { paymentUrl, transactionId };
  }

  confirmPayment(orderId: string, transactionId: string, callbackAmount?: number): Order {
    const order = store.getOrder(orderId);
    if (!order) {
      throw new Error('订单不存在');
    }
    if (!order.paymentTransactionId) {
      throw new Error('订单未发起支付，无法确认');
    }
    if (order.paymentTransactionId !== transactionId) {
      throw new Error('交易号不匹配，回调被拒绝');
    }
    if (callbackAmount !== undefined && Math.abs(callbackAmount - order.totalAmount) > 0.0001) {
      throw new Error('回调金额与订单金额不匹配，回调被拒绝');
    }

    const nextStatus = OrderStateMachine.getNextStatus(order.status, 'PAY_SUCCESS');
    order.status = nextStatus;
    order.paidAt = new Date();
    order.paymentTransactionId = transactionId;
    store.saveOrder(order);

    inventoryService.confirmStock(order.items);
    return order;
  }

  shipOrder(orderId: string): Order {
    const order = store.getOrder(orderId);
    if (!order) {
      throw new Error('订单不存在');
    }
    const nextStatus = OrderStateMachine.getNextStatus(order.status, 'SHIP');
    order.status = nextStatus;
    order.shippedAt = new Date();
    store.saveOrder(order);
    return order;
  }

  confirmReceipt(orderId: string): Order {
    const order = store.getOrder(orderId);
    if (!order) {
      throw new Error('订单不存在');
    }
    const nextStatus = OrderStateMachine.getNextStatus(order.status, 'CONFIRM_RECEIPT');
    order.status = nextStatus;
    order.completedAt = new Date();
    store.saveOrder(order);
    return order;
  }

  closeOrder(orderId: string): Order {
    const order = store.getOrder(orderId);
    if (!order) {
      throw new Error('订单不存在');
    }
    const nextStatus = OrderStateMachine.getNextStatus(order.status, 'CLOSE');
    order.status = nextStatus;
    order.closedAt = new Date();
    store.saveOrder(order);

    if (nextStatus === OrderStatus.CLOSED) {
      inventoryService.releaseStock(order.items);
    }
    return order;
  }

  applyRefund(orderId: string, userId: string, reason: string): Order {
    const order = store.getOrder(orderId);
    if (!order) {
      throw new Error('订单不存在');
    }
    if (order.userId !== userId) {
      throw new Error('无权操作此订单');
    }
    const nextStatus = OrderStateMachine.getNextStatus(order.status, 'APPLY_REFUND');
    order.status = nextStatus;
    store.saveOrder(order);
    return order;
  }
}

export const orderService = new OrderService();
