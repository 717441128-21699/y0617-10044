import { OrderStatus } from '../models/types';

interface Transition {
  from: OrderStatus;
  to: OrderStatus;
  event: string;
}

const transitions: Transition[] = [
  { from: OrderStatus.PENDING_PAYMENT, to: OrderStatus.PENDING_SHIPMENT, event: 'PAY_SUCCESS' },
  { from: OrderStatus.PENDING_PAYMENT, to: OrderStatus.CLOSED, event: 'CLOSE' },
  { from: OrderStatus.PENDING_SHIPMENT, to: OrderStatus.SHIPPED, event: 'SHIP' },
  { from: OrderStatus.PENDING_SHIPMENT, to: OrderStatus.REFUND_APPLIED, event: 'APPLY_REFUND' },
  { from: OrderStatus.SHIPPED, to: OrderStatus.COMPLETED, event: 'CONFIRM_RECEIPT' },
  { from: OrderStatus.SHIPPED, to: OrderStatus.REFUND_APPLIED, event: 'APPLY_REFUND' },
  { from: OrderStatus.COMPLETED, to: OrderStatus.REFUND_APPLIED, event: 'APPLY_REFUND' },
  { from: OrderStatus.REFUND_APPLIED, to: OrderStatus.REFUNDING, event: 'MERCHANT_APPROVE_REFUND' },
  { from: OrderStatus.REFUND_APPLIED, to: OrderStatus.PENDING_SHIPMENT, event: 'MERCHANT_REJECT_REFUND' },
  { from: OrderStatus.REFUNDING, to: OrderStatus.REFUNDED, event: 'REFUND_SUCCESS' },
  { from: OrderStatus.REFUNDING, to: OrderStatus.REFUND_APPLIED, event: 'REFUND_FAIL' },
];

const transitionMap = new Map<string, OrderStatus>();
for (const t of transitions) {
  transitionMap.set(`${t.from}:${t.event}`, t.to);
}

export class OrderStateMachine {
  static canTransition(current: OrderStatus, event: string): boolean {
    return transitionMap.has(`${current}:${event}`);
  }

  static getNextStatus(current: OrderStatus, event: string): OrderStatus {
    const next = transitionMap.get(`${current}:${event}`);
    if (!next) {
      throw new Error(
        `非法状态跳转: 当前状态[${current}]不允许触发事件[${event}]`
      );
    }
    return next;
  }

  static getValidEvents(current: OrderStatus): string[] {
    const events: string[] = [];
    for (const t of transitions) {
      if (t.from === current) {
        events.push(t.event);
      }
    }
    return events;
  }
}
