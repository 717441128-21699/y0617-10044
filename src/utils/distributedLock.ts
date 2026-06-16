export class DistributedLock {
  private locks = new Map<string, { holder: string; acquiredAt: number; ttl: number }>();

  async acquire(key: string, holder: string, ttlMs: number = 10000): Promise<boolean> {
    const existing = this.locks.get(key);
    if (existing) {
      if (Date.now() - existing.acquiredAt > existing.ttl) {
        this.locks.delete(key);
      } else {
        return false;
      }
    }
    this.locks.set(key, { holder, acquiredAt: Date.now(), ttl: ttlMs });
    return true;
  }

  async release(key: string, holder: string): Promise<boolean> {
    const existing = this.locks.get(key);
    if (!existing || existing.holder !== holder) {
      return false;
    }
    this.locks.delete(key);
    return true;
  }

  async withLock<T>(key: string, ttlMs: number, fn: () => Promise<T>): Promise<T> {
    const holder = `${process.pid}-${Date.now()}-${Math.random()}`;
    const acquired = await this.acquire(key, holder, ttlMs);
    if (!acquired) {
      throw new Error(`获取分布式锁失败: key=${key}`);
    }
    try {
      return await fn();
    } finally {
      await this.release(key, holder);
    }
  }
}

export const distributedLock = new DistributedLock();
