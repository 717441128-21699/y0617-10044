import { store } from '../store/dataStore';
import { inventoryService } from '../services/inventoryService';
import { OrderStatus } from '../models/types';

export class OrderScheduler {
  private timer: NodeJS.Timeout | null = null;

  start(intervalMs: number = 60000): void {
    this.timer = setInterval(() => {
      this.scanExpiredOrders();
    }, intervalMs);
    this.scanExpiredOrders();
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private async scanExpiredOrders(): Promise<void> {
    const expiredOrders = store.getPendingPaymentOrders();
    for (const order of expiredOrders) {
      try {
        order.status = OrderStatus.CLOSED;
        order.closedAt = new Date();
        store.saveOrder(order);
        await inventoryService.releaseStock(order.items);
      } catch {
        // log error in production
      }
    }
  }
}

export const orderScheduler = new OrderScheduler();
