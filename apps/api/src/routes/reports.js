import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { success, error, formatDecimal } from '../utils/helpers.js';
import ExcelJS from 'exceljs';

const router = Router();
router.use(authenticate);
router.use(authorize('ADMIN', 'MANAGER'));

/** GET /api/reports/sales-summary */
router.get('/sales-summary', async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const { startDate, endDate } = req.query;
    const where = { type: 'SALE', isVoid: false };
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }
    const sales = await prisma.transaction.findMany({ where, orderBy: { date: 'desc' }, include: { customer: { select: { name: true } } } });
    const totalTrays = sales.reduce((s, t) => s + (t.trays || 0), 0);
    const totalAmount = sales.reduce((s, t) => s + parseFloat(t.saleTotal?.toString() || '0'), 0);
    return success(res, {
      totalSales: sales.length, totalTrays, totalAmount: Math.round(totalAmount * 100) / 100,
      sales: sales.map(t => ({ id: t.id, date: t.date, customer: t.customer?.name, trays: t.trays, effectiveRate: formatDecimal(t.effectiveRate), saleTotal: formatDecimal(t.saleTotal) })),
    });
  } catch (err) { next(err); }
});

/** GET /api/reports/payments-summary */
router.get('/payments-summary', async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const { startDate, endDate } = req.query;
    const where = { type: 'PAYMENT', isVoid: false };
    if (startDate || endDate) { where.date = {}; if (startDate) where.date.gte = new Date(startDate); if (endDate) where.date.lte = new Date(endDate); }
    const payments = await prisma.transaction.findMany({ where, orderBy: { date: 'desc' }, include: { customer: { select: { name: true } } } });
    const totalAmount = payments.reduce((s, t) => s + parseFloat(t.amount?.toString() || '0'), 0);
    const byMode = {};
    payments.forEach(p => { const mode = p.paymentMode || 'OTHER'; byMode[mode] = (byMode[mode] || 0) + parseFloat(p.amount?.toString() || '0'); });
    return success(res, {
      totalPayments: payments.length, totalAmount: Math.round(totalAmount * 100) / 100, byMode,
      payments: payments.map(t => ({ id: t.id, date: t.date, customer: t.customer?.name, amount: formatDecimal(t.amount), paymentMode: t.paymentMode, referenceNo: t.referenceNo })),
    });
  } catch (err) { next(err); }
});

/** GET /api/reports/outstanding */
router.get('/outstanding', async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const balances = await prisma.customerBalance.findMany({
      where: { balance: { gt: 0 } },
      include: { customer: { select: { name: true, phone: true, location: true, maxBalanceLimit: true, isActive: true } } },
      orderBy: { balance: 'desc' },
    });
    const total = balances.reduce((s, b) => s + parseFloat(b.balance.toString()), 0);
    return success(res, {
      totalOutstanding: Math.round(total * 100) / 100, count: balances.length,
      customers: balances.map(b => ({ customerId: b.customerId, name: b.customer.name, phone: b.customer.phone, location: b.customer.location, balance: formatDecimal(b.balance), maxBalanceLimit: formatDecimal(b.customer.maxBalanceLimit), oldestUnpaidDate: b.oldestUnpaidDate, isActive: b.customer.isActive })),
    });
  } catch (err) { next(err); }
});

/** GET /api/reports/overdue */
router.get('/overdue', async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const config = await prisma.systemConfig.findUnique({ where: { key: 'overdueDays' } });
    const overdueDays = config ? parseInt(config.value) : 30;
    const cutoff = new Date(); cutoff.setUTCDate(cutoff.getUTCDate() - overdueDays);
    const overdue = await prisma.customerBalance.findMany({
      where: { balance: { gt: 0 }, oldestUnpaidDate: { lte: cutoff } },
      include: { customer: { select: { name: true, phone: true, location: true } } },
      orderBy: { oldestUnpaidDate: 'asc' },
    });
    return success(res, {
      overdueDays, count: overdue.length,
      customers: overdue.map(b => {
        const days = Math.floor((Date.now() - new Date(b.oldestUnpaidDate).getTime()) / 86400000);
        return { customerId: b.customerId, name: b.customer.name, phone: b.customer.phone, balance: formatDecimal(b.balance), oldestUnpaidDate: b.oldestUnpaidDate, daysPending: days };
      }),
    });
  } catch (err) { next(err); }
});

/** GET /api/reports/export/excel */
router.get('/export/excel', async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const { customerId, startDate, endDate } = req.query;
    if (!customerId) return error(res, 'customerId is required', 400);
    const customer = await prisma.customer.findUnique({ where: { id: customerId } });
    if (!customer) return error(res, 'Customer not found', 404);
    const where = { customerId, isVoid: false };
    if (startDate || endDate) { where.date = {}; if (startDate) where.date.gte = new Date(startDate); if (endDate) where.date.lte = new Date(endDate); }
    const transactions = await prisma.transaction.findMany({ where, orderBy: { date: 'asc' } });

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('Ledger');
    ws.columns = [
      { header: 'Date', key: 'date', width: 14 },
      { header: 'Type', key: 'type', width: 10 },
      { header: 'Trays', key: 'trays', width: 8 },
      { header: 'Rate (₹)', key: 'rate', width: 12, style: { numFmt: '₹#,##0.00' } },
      { header: 'Adjustment (₹)', key: 'adj', width: 14, style: { numFmt: '₹#,##0.00' } },
      { header: 'Amount (₹)', key: 'amount', width: 14, style: { numFmt: '₹#,##0.00' } },
      { header: 'Mode', key: 'mode', width: 14 },
      { header: 'Reference', key: 'ref', width: 16 },
      { header: 'Balance (₹)', key: 'balance', width: 14, style: { numFmt: '₹#,##0.00' } },
    ];
    let running = 0;
    transactions.forEach(t => {
      const amt = t.type === 'SALE' ? parseFloat(t.saleTotal?.toString() || '0') : -parseFloat(t.amount?.toString() || '0');
      running += amt;
      ws.addRow({ date: t.date.toISOString().split('T')[0], type: t.type, trays: t.trays || '', rate: formatDecimal(t.neccRate), adj: formatDecimal(t.rateAdjustment), amount: t.type === 'SALE' ? formatDecimal(t.saleTotal) : formatDecimal(t.amount), mode: t.paymentMode || '', ref: t.referenceNo || '', balance: Math.round(running * 100) / 100 });
    });
    // Summary row
    ws.addRow({});
    ws.addRow({ date: 'TOTAL', amount: Math.round(running * 100) / 100 });

    const sd = startDate || 'all'; const ed = endDate || 'all';
    const filename = `${customer.name.replace(/\s+/g, '_')}_${sd}_${ed}.xlsx`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    await wb.xlsx.write(res);
    res.end();
  } catch (err) { next(err); }
});

export default router;
