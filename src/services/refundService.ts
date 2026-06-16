import { v4 as uuidv4 } from 'uuid';
import { store } from '../store/dataStore';
import { orderService } from './orderService';
import { paymentService } from './paymentService';
import { OrderStateMachine } from './orderStateMachine';
import { OrderStatus, RefundRecord } from '../models/types';

export class RefundService {
  applyRefund(orderId: string, userId: string, reason: string): RefundRecord {
    const order = store.getOrder(orderId);
    if (!order) {
      throw new Error('订单不存在');
    }
    if (order.userId !== userId) {
      throw new Error('无权操作此订单');
    }

    const previousStatus = order.status;
    orderService.applyRefund(orderId, userId, reason);

    const refund: RefundRecord = {
      refundId: uuidv4(),
      orderId,
      userId,
      amount: order.totalAmount,
      reason,
      status: 'APPLIED',
      orderStatusBeforeRefund: previousStatus,
      createdAt: new Date(),
    };

    store.saveRefund(refund);
    return refund;
  }

  merchantApprove(refundId: string): RefundRecord {
    const refund = store.getRefund(refundId);
    if (!refund) {
      throw new Error('退款记录不存在');
    }
    if (refund.status !== 'APPLIED') {
      throw new Error(`退款状态不正确，当前: ${refund.status}`);
    }

    const order = store.getOrder(refund.orderId);
    if (!order) {
      throw new Error('关联订单不存在');
    }

    const nextStatus = OrderStateMachine.getNextStatus(order.status, 'MERCHANT_APPROVE_REFUND');
    order.status = nextStatus;
    store.saveOrder(order);

    refund.status = 'MERCHANT_APPROVED';
    refund.merchantApprovedAt = new Date();
    store.saveRefund(refund);

    this.processRefund(refundId);
    return store.getRefund(refundId)!;
  }

  merchantReject(refundId: string): RefundRecord {
    const refund = store.getRefund(refundId);
    if (!refund) {
      throw new Error('退款记录不存在');
    }
    if (refund.status !== 'APPLIED') {
      throw new Error(`退款状态不正确，当前: ${refund.status}`);
    }

    const order = store.getOrder(refund.orderId);
    if (!order) {
      throw new Error('关联订单不存在');
    }

    order.status = refund.orderStatusBeforeRefund;
    store.saveOrder(order);

    refund.status = 'MERCHANT_REJECTED';
    refund.merchantRejectedAt = new Date();
    store.saveRefund(refund);
    return refund;
  }

  private async processRefund(refundId: string): Promise<void> {
    const refund = store.getRefund(refundId);
    if (!refund) return;

    const order = store.getOrder(refund.orderId);
    if (!order) return;

    const nextStatus = OrderStateMachine.getNextStatus(order.status, 'REFUND_SUCCESS');
    order.status = nextStatus;
    store.saveOrder(order);

    refund.status = 'REFUNDING';
    store.saveRefund(refund);

    try {
      const result = await paymentService.callRefundApi(
        order.paymentTransactionId!,
        refund.amount
      );

      if (result.success) {
        order.status = OrderStatus.REFUNDED;
        store.saveOrder(order);
        refund.status = 'REFUNDED';
        refund.refundedAt = new Date();
        store.saveRefund(refund);
      } else {
        order.status = OrderStatus.REFUND_APPLIED;
        store.saveOrder(order);
        refund.status = 'REFUND_FAILED';
        store.saveRefund(refund);
      }
    } catch {
      order.status = OrderStatus.REFUND_APPLIED;
      store.saveOrder(order);
      refund.status = 'REFUND_FAILED';
      store.saveRefund(refund);
    }
  }
}

export const refundService = new RefundService();
