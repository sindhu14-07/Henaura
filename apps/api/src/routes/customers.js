import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createCustomerSchema, updateCustomerSchema, paginationSchema, customerFilterSchema } from '../utils/validators.js';
import { success, error, formatCustomer, formatDecimal } from '../utils/helpers.js';
import { createAuditLog } from '../services/auditService.js';

const router = Router();

// All routes require authentication
router.use(authenticate);

/**
 * GET /api/customers
 */
router.get('/', async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const { page = 1, limit = 20, sortBy = 'name', sortOrder = 'asc' } = req.query;
    const { search, isActive } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const where = {};
    if (isActive !== undefined) where.isActive = isActive === 'true';
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
        { location: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [customers, total] = await Promise.all([
      prisma.customer.findMany({
        where,
        include: { balance: true },
        orderBy: { [sortBy]: sortOrder },
        skip,
        take: limitNum,
      }),
      prisma.customer.count({ where }),
    ]);

    return success(res, customers.map(formatCustomer), {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/customers/:id
 */
router.get('/:id', async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const customer = await prisma.customer.findUnique({
      where: { id: req.params.id },
      include: { balance: true },
    });

    if (!customer) return error(res, 'Customer not found', 404);
    return success(res, formatCustomer(customer));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/customers/:id/ledger
 */
router.get('/:id/ledger', async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const { startDate, endDate, page = 1, limit = 50 } = req.query;

    const pageNum = Math.max(1, parseInt(page));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit)));
    const skip = (pageNum - 1) * limitNum;

    const where = { customerId: req.params.id, isVoid: false };
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        orderBy: { date: 'asc' },
        skip,
        take: limitNum,
        include: { createdBy: { select: { name: true } } },
      }),
      prisma.transaction.count({ where }),
    ]);

    // Compute running balance
    let runningBalance = 0;

    // If paginated, we need to sum all transactions before this page
    if (skip > 0) {
      const prior = await prisma.transaction.findMany({
        where: { ...where },
        orderBy: { date: 'asc' },
        take: skip,
      });
      for (const t of prior) {
        if (t.type === 'SALE') runningBalance += parseFloat(t.saleTotal.toString());
        else runningBalance += -parseFloat(t.amount.toString());
      }
    }

    const ledger = transactions.map(t => {
      const amt = t.type === 'SALE'
        ? parseFloat(t.saleTotal.toString())
        : -parseFloat(t.amount.toString());
      runningBalance += amt;

      return {
        id: t.id,
        date: t.date,
        type: t.type,
        trays: t.trays,
        neccRate: formatDecimal(t.neccRate),
        rateAdjustment: formatDecimal(t.rateAdjustment),
        effectiveRate: formatDecimal(t.effectiveRate),
        saleTotal: formatDecimal(t.saleTotal),
        amount: formatDecimal(t.amount),
        paymentMode: t.paymentMode,
        referenceNo: t.referenceNo,
        notes: t.notes,
        runningBalance: Math.round(runningBalance * 100) / 100,
        createdBy: t.createdBy?.name,
      };
    });

    return success(res, ledger, {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum),
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/customers
 */
router.post('/', authorize('ADMIN', 'MANAGER'), validate({ body: createCustomerSchema }), async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;

    const customer = await prisma.customer.create({
      data: req.body,
    });

    // Initialize balance record
    await prisma.customerBalance.create({
      data: { customerId: customer.id, balance: 0 },
    });

    await createAuditLog(prisma, {
      userId: req.user.id,
      action: 'CREATE',
      entity: 'Customer',
      entityId: customer.id,
      newValue: req.body,
      ipAddress: req.ip,
    });

    const full = await prisma.customer.findUnique({
      where: { id: customer.id },
      include: { balance: true },
    });

    return success(res, formatCustomer(full), null, 201);
  } catch (err) {
    next(err);
  }
});

/**
 * PUT /api/customers/:id
 */
router.put('/:id', authorize('ADMIN', 'MANAGER'), validate({ body: updateCustomerSchema }), async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;

    const existing = await prisma.customer.findUnique({ where: { id: req.params.id } });
    if (!existing) return error(res, 'Customer not found', 404);

    const customer = await prisma.customer.update({
      where: { id: req.params.id },
      data: req.body,
      include: { balance: true },
    });

    await createAuditLog(prisma, {
      userId: req.user.id,
      action: 'UPDATE',
      entity: 'Customer',
      entityId: customer.id,
      oldValue: existing,
      newValue: req.body,
      ipAddress: req.ip,
    });

    return success(res, formatCustomer(customer));
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/customers/:id
 */
router.delete('/:id', authorize('ADMIN'), async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;

    // Check for existing transactions
    const txCount = await prisma.transaction.count({
      where: { customerId: req.params.id },
    });

    if (txCount > 0) {
      return error(res, 'Cannot delete customer with existing transactions. Deactivate instead.', 409);
    }

    await prisma.customerBalance.deleteMany({ where: { customerId: req.params.id } });
    await prisma.customer.delete({ where: { id: req.params.id } });

    await createAuditLog(prisma, {
      userId: req.user.id,
      action: 'DELETE',
      entity: 'Customer',
      entityId: req.params.id,
      ipAddress: req.ip,
    });

    return success(res, { message: 'Customer deleted' });
  } catch (err) {
    next(err);
  }
});

export default router;
