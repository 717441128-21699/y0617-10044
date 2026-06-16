import { Router, Request, Response } from 'express';
import { orderService } from '../services/orderService';
import { OrderStatusLabels } from '../models/types';

const router = Router();

router.post('/', async (req: Request, res: Response) => {
  try {
    const { userId, items } = req.body;
    if (!userId || !items || !Array.isArray(items) || items.length === 0) {
      res.status(400).json({ success: false, message: '参数错误: 需要 userId 和 items' });
      return;
    }
    for (const item of items) {
      if (!item.skuId || item.quantity === undefined || item.unitPrice === undefined) {
        res.status(400).json({ success: false, message: '商品项缺少 skuId/quantity/unitPrice' });
        return;
      }
    }
    const order = await orderService.createOrder(userId, items);
    res.status(201).json({
      success: true,
      data: {
        ...order,
        statusLabel: OrderStatusLabels[order.status],
      },
    });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.get('/user/:userId', (req: Request, res: Response) => {
  const orders = orderService.getOrdersByUser(req.params.userId);
  res.json({
    success: true,
    data: orders.map(o => ({ ...o, statusLabel: OrderStatusLabels[o.status] })),
  });
});

router.get('/:orderId', (req: Request, res: Response) => {
  const order = orderService.getOrder(req.params.orderId);
  if (!order) {
    res.status(404).json({ success: false, message: '订单不存在' });
    return;
  }
  res.json({ success: true, data: { ...order, statusLabel: OrderStatusLabels[order.status] } });
});

router.post('/:orderId/pay', (req: Request, res: Response) => {
  try {
    const result = orderService.payOrder(req.params.orderId);
    res.json({ success: true, data: result });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/:orderId/ship', (req: Request, res: Response) => {
  try {
    const order = orderService.shipOrder(req.params.orderId);
    res.json({ success: true, data: { ...order, statusLabel: OrderStatusLabels[order.status] } });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/:orderId/confirm-receipt', (req: Request, res: Response) => {
  try {
    const order = orderService.confirmReceipt(req.params.orderId);
    res.json({ success: true, data: { ...order, statusLabel: OrderStatusLabels[order.status] } });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/:orderId/close', (req: Request, res: Response) => {
  try {
    const order = orderService.closeOrder(req.params.orderId);
    res.json({ success: true, data: { ...order, statusLabel: OrderStatusLabels[order.status] } });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
