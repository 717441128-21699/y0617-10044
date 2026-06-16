import { Order, RefundRecord, InventoryItem } from '../models/types';

class DataStore {
  private orders = new Map<string, Order>();
  private refunds = new Map<string, RefundRecord>();
  private inventory = new Map<string, InventoryItem>();
  private processedCallbacks = new Set<string>();

  initInventory(items: InventoryItem[]): void {
    for (const item of items) {
      this.inventory.set(item.skuId, { ...item });
    }
  }

  getOrder(orderId: string): Order | undefined {
    return this.orders.get(orderId);
  }

  saveOrder(order: Order): void {
    this.orders.set(order.orderId, order);
  }

  getOrdersByUser(userId: string): Order[] {
    return Array.from(this.orders.values()).filter(o => o.userId === userId);
  }

  getPendingPaymentOrders(): Order[] {
    const now = new Date();
    return Array.from(this.orders.values()).filter(
      o => o.status === 'PENDING_PAYMENT' && o.expireAt <= now
    );
  }

  getAllPendingPaymentOrders(): Order[] {
    return Array.from(this.orders.values()).filter(
      o => o.status === 'PENDING_PAYMENT'
    );
  }

  getInventory(skuId: string): InventoryItem | undefined {
    return this.inventory.get(skuId);
  }

  updateInventory(skuId: string, item: InventoryItem): void {
    this.inventory.set(skuId, item);
  }

  getAllInventory(): InventoryItem[] {
    return Array.from(this.inventory.values());
  }

  getRefund(refundId: string): RefundRecord | undefined {
    return this.refunds.get(refundId);
  }

  saveRefund(refund: RefundRecord): void {
    this.refunds.set(refund.refundId, refund);
  }

  getRefundsByOrder(orderId: string): RefundRecord[] {
    return Array.from(this.refunds.values()).filter(r => r.orderId === orderId);
  }

  isCallbackProcessed(callbackId: string): boolean {
    return this.processedCallbacks.has(callbackId);
  }

  markCallbackProcessed(callbackId: string): void {
    this.processedCallbacks.add(callbackId);
  }
}

export const store = new DataStore();

export function initSeedData(): void {
  store.initInventory([
    { skuId: 'SKU-001', totalStock: 100, reservedStock: 0 },
    { skuId: 'SKU-002', totalStock: 50, reservedStock: 0 },
    { skuId: 'SKU-003', totalStock: 200, reservedStock: 0 },
  ]);
}
