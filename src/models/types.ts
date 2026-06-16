export enum OrderStatus {
  PENDING_PAYMENT = 'PENDING_PAYMENT',
  PENDING_SHIPMENT = 'PENDING_SHIPMENT',
  SHIPPED = 'SHIPPED',
  COMPLETED = 'COMPLETED',
  CLOSED = 'CLOSED',
  REFUND_APPLIED = 'REFUND_APPLIED',
  REFUNDING = 'REFUNDING',
  REFUNDED = 'REFUNDED',
}

export const OrderStatusLabels: Record<OrderStatus, string> = {
  [OrderStatus.PENDING_PAYMENT]: '待付款',
  [OrderStatus.PENDING_SHIPMENT]: '待发货',
  [OrderStatus.SHIPPED]: '已发货',
  [OrderStatus.COMPLETED]: '已完成',
  [OrderStatus.CLOSED]: '已关闭',
  [OrderStatus.REFUND_APPLIED]: '退款申请中',
  [OrderStatus.REFUNDING]: '退款中',
  [OrderStatus.REFUNDED]: '已退款',
};

export interface OrderItem {
  skuId: string;
  skuName: string;
  quantity: number;
  unitPrice: number;
}

export interface Order {
  orderId: string;
  userId: string;
  items: OrderItem[];
  totalAmount: number;
  status: OrderStatus;
  paymentTransactionId?: string;
  createdAt: Date;
  paidAt?: Date;
  shippedAt?: Date;
  completedAt?: Date;
  closedAt?: Date;
  expireAt: Date;
}

export interface RefundRecord {
  refundId: string;
  orderId: string;
  userId: string;
  amount: number;
  reason: string;
  status: 'APPLIED' | 'MERCHANT_APPROVED' | 'MERCHANT_REJECTED' | 'REFUNDING' | 'REFUNDED' | 'REFUND_FAILED';
  orderStatusBeforeRefund: OrderStatus;
  merchantApprovedAt?: Date;
  merchantRejectedAt?: Date;
  refundedAt?: Date;
  createdAt: Date;
}

export interface InventoryItem {
  skuId: string;
  totalStock: number;
  reservedStock: number;
}
