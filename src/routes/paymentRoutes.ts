import { Router, Request, Response } from 'express';
import { paymentService } from '../services/paymentService';

const router = Router();

router.post('/callback', (req: Request, res: Response) => {
  try {
    const { orderId, transactionId, amount, status, timestamp, nonce, sign } = req.body;
    if (!orderId || !transactionId || !amount || !status || !timestamp || !nonce || !sign) {
      res.status(400).json({ success: false, message: '回调参数不完整' });
      return;
    }
    const result = paymentService.processCallback({
      orderId,
      transactionId,
      amount,
      status,
      timestamp,
      nonce,
      sign,
    });
    res.json(result);
  } catch (err: any) {
    res.status(500).json({ success: false, message: err.message });
  }
});

router.post('/simulate/:orderId', (req: Request, res: Response) => {
  try {
    const callbackParams = paymentService.simulatePayment(req.params.orderId);
    res.json({ success: true, data: callbackParams });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

router.post('/simulate-and-callback/:orderId', (req: Request, res: Response) => {
  try {
    const callbackParams = paymentService.simulatePayment(req.params.orderId);
    const result = paymentService.processCallback(callbackParams);
    res.json({ success: true, callback: callbackParams, result });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
