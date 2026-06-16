import { Router, Request, Response } from 'express';
import { store } from '../store/dataStore';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  const items = store.getAllInventory();
  res.json({
    success: true,
    data: items.map(i => ({
      skuId: i.skuId,
      totalStock: i.totalStock,
      reservedStock: i.reservedStock,
      availableStock: i.totalStock - i.reservedStock,
    })),
  });
});

router.get('/:skuId', (req: Request, res: Response) => {
  const item = store.getInventory(req.params.skuId);
  if (!item) {
    res.status(404).json({ success: false, message: 'SKU不存在' });
    return;
  }
  res.json({
    success: true,
    data: {
      skuId: item.skuId,
      totalStock: item.totalStock,
      reservedStock: item.reservedStock,
      availableStock: item.totalStock - item.reservedStock,
    },
  });
});

export default router;
