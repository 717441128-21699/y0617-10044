import { store } from '../store/dataStore';
import { distributedLock } from '../utils/distributedLock';
import { OrderItem } from '../models/types';

export class InventoryService {
  async reserveStock(items: OrderItem[]): Promise<{ success: boolean; failedSku?: string; reservedItems: OrderItem[] }> {
    const reservedItems: OrderItem[] = [];
    for (const item of items) {
      const lockKey = `inventory:${item.skuId}`;
      try {
        const result = await distributedLock.withLock(lockKey, 5000, async () => {
          const inv = store.getInventory(item.skuId);
          if (!inv) {
            return { success: false, failedSku: item.skuId };
          }
          const available = inv.totalStock - inv.reservedStock;
          if (available < item.quantity) {
            return { success: false, failedSku: item.skuId };
          }
          inv.reservedStock += item.quantity;
          store.updateInventory(item.skuId, inv);
          return { success: true };
        });
        if (!result.success) {
          await this.releaseStock(reservedItems);
          return { success: false, failedSku: (result as any).failedSku || item.skuId, reservedItems };
        }
        reservedItems.push(item);
      } catch {
        await this.releaseStock(reservedItems);
        return { success: false, failedSku: item.skuId, reservedItems };
      }
    }
    return { success: true, reservedItems };
  }

  async releaseStock(items: OrderItem[]): Promise<void> {
    for (const item of items) {
      const lockKey = `inventory:${item.skuId}`;
      try {
        await distributedLock.withLock(lockKey, 5000, async () => {
          const inv = store.getInventory(item.skuId);
          if (inv) {
            inv.reservedStock = Math.max(0, inv.reservedStock - item.quantity);
            store.updateInventory(item.skuId, inv);
          }
        });
      } catch {
        // log error in production
      }
    }
  }

  async confirmStock(items: OrderItem[]): Promise<void> {
    for (const item of items) {
      const lockKey = `inventory:${item.skuId}`;
      try {
        await distributedLock.withLock(lockKey, 5000, async () => {
          const inv = store.getInventory(item.skuId);
          if (inv) {
            const deduct = Math.min(inv.reservedStock, item.quantity);
            inv.reservedStock -= deduct;
            inv.totalStock -= deduct;
            store.updateInventory(item.skuId, inv);
          }
        });
      } catch {
        // log error in production
      }
    }
  }
}

export const inventoryService = new InventoryService();
