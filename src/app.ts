import express from 'express';
import orderRoutes from './routes/orderRoutes';
import paymentRoutes from './routes/paymentRoutes';
import refundRoutes from './routes/refundRoutes';
import inventoryRoutes from './routes/inventoryRoutes';
import { initSeedData } from './store/dataStore';
import { orderScheduler } from './scheduler/orderScheduler';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

initSeedData();

app.use('/api/orders', orderRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/refunds', refundRoutes);
app.use('/api/inventory', inventoryRoutes);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

orderScheduler.start(60000);

app.listen(PORT, () => {
  console.log(`订单生命周期管理系统已启动，端口: ${PORT}`);
  console.log(`API 基础路径: http://localhost:${PORT}/api`);
  console.log(`超时订单扫描间隔: 60s`);
});

process.on('SIGTERM', () => {
  orderScheduler.stop();
  process.exit(0);
});

process.on('SIGINT', () => {
  orderScheduler.stop();
  process.exit(0);
});

export default app;
