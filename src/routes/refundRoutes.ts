import { Router, Request, Response } from 'express';
import { refundService } from '../services/refundService';
import { store } from '../store/dataStore';

const router = Router();

router.post('/apply', (req: Request, res: Response) => {
  try {
    const { orderId, userId, reason } = req.body;
    if (!orderId || !userId || !reason) {
      res.status(400).json({ success: false, message: '参数不完整: 需要 orderId, userId, reason' });
      return;
    }
    const refund = refundService.applyRefund(orderId, userId, reason);
    res.status(201).json({ success: true, data: refund });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.get('/order/:orderId', (req: Request, res: Response) => {
  const refunds = store.getRefundsByOrder(req.params.orderId);
  res.json({ success: true, data: refunds });
});

router.get('/:refundId', (req: Request, res: Response) => {
  const refund = store.getRefund(req.params.refundId);
  if (!refund) {
    res.status(404).json({ success: false, message: '退款记录不存在' });
    return;
  }
  res.json({ success: true, data: refund });
});

router.post('/:refundId/approve', (req: Request, res: Response) => {
  try {
    const refund = refundService.merchantApprove(req.params.refundId);
    res.json({ success: true, data: refund });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/:refundId/reject', (req: Request, res: Response) => {
  try {
    const refund = refundService.merchantReject(req.params.refundId);
    res.json({ success: true, data: refund });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
