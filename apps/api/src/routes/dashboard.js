import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { success, formatDecimal } from '../utils/helpers.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const today = new Date(); today.setUTCHours(0, 0, 0, 0);
    const thirtyDaysAgo = new Date(today); thirtyDaysAgo.setUTCDate(thirtyDaysAgo.getUTCDate() - 30);
    const sevenDaysAgo = new Date(today); sevenDaysAgo.setUTCDate(sevenDaysAgo.getUTCDate() - 7);

    // Today's sales
    const todaySales = await prisma.transaction.findMany({
      where: { type: 'SALE', date: today, isVoid: false },
    });
    const todayTrays = todaySales.reduce((s, t) => s + (t.trays || 0), 0);
    const todayRevenue = todaySales.reduce((s, t) => s + parseFloat(t.saleTotal?.toString() || '0'), 0);

    // Today's payments
    const todayPayments = await prisma.transaction.findMany({
      where: { type: 'PAYMENT', date: today, isVoid: false },
    });
    const todayCollected = todayPayments.reduce((s, t) => s + parseFloat(t.amount?.toString() || '0'), 0);

    // Total outstanding
    const allBalances = await prisma.customerBalance.findMany({ where: { balance: { gt: 0 } } });
    const totalOutstanding = allBalances.reduce((s, b) => s + parseFloat(b.balance.toString()), 0);

    // Overdue count
    const config = await prisma.systemConfig.findUnique({ where: { key: 'overdueDays' } });
    const overdueDays = config ? parseInt(config.value) : 30;
    const cutoff = new Date(); cutoff.setUTCDate(cutoff.getUTCDate() - overdueDays);
    const overdueCount = await prisma.customerBalance.count({
      where: { balance: { gt: 0 }, oldestUnpaidDate: { lte: cutoff } },
    });

    // Active customers
    const activeCustomers = await prisma.customer.count({ where: { isActive: true } });

    // NECC rate today
    const neccRate = await prisma.neccRate.findUnique({ where: { date: today } });

    // Weekly trend (last 7 days)
    const weekSales = await prisma.transaction.findMany({
      where: { type: 'SALE', date: { gte: sevenDaysAgo }, isVoid: false },
    });
    const weekRevenue = weekSales.reduce((s, t) => s + parseFloat(t.saleTotal?.toString() || '0'), 0);

    return success(res, {
      today: {
        sales: todaySales.length,
        trays: todayTrays,
        revenue: Math.round(todayRevenue * 100) / 100,
        collected: Math.round(todayCollected * 100) / 100,
      },
      outstanding: {
        total: Math.round(totalOutstanding * 100) / 100,
        overdueCount,
      },
      activeCustomers,
      neccRate: neccRate ? formatDecimal(neccRate.rate) : null,
      weekRevenue: Math.round(weekRevenue * 100) / 100,
    });
  } catch (err) { next(err); }
});

export default router;
