import * as crypto from 'crypto';
import { store } from '../store/dataStore';
import { orderService } from './orderService';
import { verifySignature, generateSignature } from '../utils/crypto';

export interface PaymentCallbackParams {
  orderId: string;
  transactionId: string;
  amount: string;
  status: 'SUCCESS' | 'FAILED';
  timestamp: string;
  nonce: string;
  sign: string;
}

export interface RefundCallbackParams {
  refundTransactionId: string;
  originalTransactionId: string;
  amount: string;
  status: 'SUCCESS' | 'FAILED';
  timestamp: string;
  nonce: string;
  sign: string;
}

export class PaymentService {
  processCallback(params: PaymentCallbackParams): { success: boolean; message: string } {
    const callbackId = `${params.transactionId}:${params.timestamp}:${params.nonce}`;
    if (store.isCallbackProcessed(callbackId)) {
      return { success: true, message: '回调已处理(幂等)' };
    }

    const signParams: Record<string, string> = {
      orderId: params.orderId,
      transactionId: params.transactionId,
      amount: params.amount,
      status: params.status,
    };

    if (!verifySignature(signParams, params.timestamp, params.nonce, params.sign)) {
      return { success: false, message: '签名验证失败' };
    }

    if (params.status !== 'SUCCESS') {
      store.markCallbackProcessed(callbackId);
      return { success: true, message: '支付失败，不更新订单状态' };
    }

    try {
      orderService.confirmPayment(params.orderId, params.transactionId);
      store.markCallbackProcessed(callbackId);
      return { success: true, message: '支付确认成功' };
    } catch (err: any) {
      return { success: false, message: err.message };
    }
  }

  simulatePayment(orderId: string): PaymentCallbackParams {
    const order = store.getOrder(orderId);
    if (!order) {
      throw new Error('订单不存在');
    }

    const params: Record<string, string> = {
      orderId,
      transactionId: order.paymentTransactionId || `TXN-${crypto.randomUUID()}`,
      amount: order.totalAmount.toString(),
      status: 'SUCCESS',
    };

    const timestamp = Date.now().toString();
    const nonce = crypto.randomBytes(16).toString('hex');
    const sign = generateSignature(params, timestamp, nonce);

    return {
      ...params,
      status: 'SUCCESS',
      timestamp,
      nonce,
      sign,
    } as PaymentCallbackParams;
  }

  async callRefundApi(transactionId: string, amount: number): Promise<{ success: boolean; refundTransactionId?: string }> {
    const refundTransactionId = `RFN-${crypto.randomUUID()}`;
    return { success: true, refundTransactionId };
  }
}

export const paymentService = new PaymentService();
