import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { idempotency, checkIdempotencyKey } from '../middleware/idempotency.js';
import { createSaleSchema, createPaymentSchema, voidTransactionSchema } from '../utils/validators.js';
import { success, error, formatTransaction, parseDate } from '../utils/helpers.js';
import { recomputeBalance } from '../services/balanceService.js';
import { sendBalanceExceededNotification, sendNotification } from '../services/notificationService.js';
import { createAuditLog } from '../services/auditService.js';

const router = Router();
router.use(authenticate);

/**
 * POST /api/transactions/sale
 */
router.post('/sale', idempotency, validate({ body: createSaleSchema }), async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const { customerId, date, trays, neccRate, rateAdjustment = 0, notes, idempotencyKey, confirmDuplicate } = req.body;

    // Check idempotency
    const existing = await checkIdempotencyKey(prisma, idempotencyKey);
    if (existing) {
      return success(res, formatTransaction(existing));
    }

    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
      include: { balance: true }
    });
    if (!customer) {
      return error(res, 'Customer not found', 404);
    }

    const dateObj = parseDate(date);

    // Check for duplicate sale on this date
    if (!confirmDuplicate) {
      const duplicate = await prisma.transaction.findFirst({
        where: {
          customerId,
          type: 'SALE',
          date: dateObj,
          isVoid: false
        }
      });
      if (duplicate) {
        return error(res, 'Duplicate sale detected', 400, { duplicateWarning: true });
      }
    }

    const effectiveRate = neccRate + rateAdjustment;
    const saleTotal = trays * effectiveRate;

    // Run transaction
    const transaction = await prisma.$transaction(async (tx) => {
      const t = await tx.transaction.create({
        data: {
          customerId,
          type: 'SALE',
          date: dateObj,
          trays,
          neccRate,
          rateAdjustment,
          effectiveRate,
          saleTotal,
          idempotencyKey,
          notes,
          createdById: req.user.id
        }
      });

      // Recompute balance
      await recomputeBalance(tx, customerId);
      return t;
    });

    // Write audit log
    await createAuditLog(prisma, {
      userId: req.user.id,
      action: 'CREATE',
      entity: 'Transaction',
      entityId: transaction.id,
      newValue: { type: 'SALE', customerId, date, trays, saleTotal },
      ipAddress: req.ip
    });

    // Check if new balance exceeds credit limit, if so notify
    const updatedCustomer = await prisma.customer.findUnique({
      where: { id: customerId },
      include: { balance: true }
    });
    if (updatedCustomer && updatedCustomer.balance) {
      const bal = parseFloat(updatedCustomer.balance.balance.toString());
      await sendBalanceExceededNotification(prisma, updatedCustomer, bal);
    }

    return success(res, formatTransaction(transaction), null, 201);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/transactions/payment
 */
router.post('/payment', idempotency, validate({ body: createPaymentSchema }), async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const { customerId, date, amount, paymentMode, referenceNo, notes, idempotencyKey, confirmAdvance } = req.body;

    // Check idempotency
    const existing = await checkIdempotencyKey(prisma, idempotencyKey);
    if (existing) {
      return success(res, formatTransaction(existing));
    }

    const customer = await prisma.customer.findUnique({
      where: { id: customerId },
      include: { balance: true }
    });
    if (!customer) {
      return error(res, 'Customer not found', 404);
    }

    const currentBalance = customer.balance ? parseFloat(customer.balance.balance.toString()) : 0;
    
    // Check if payment is an advance (exceeds balance)
    if (!confirmAdvance && amount > currentBalance) {
      return error(res, 'Payment exceeds outstanding balance', 400, { advanceWarning: true });
    }

    const dateObj = parseDate(date);

    // Run transaction
    const transaction = await prisma.$transaction(async (tx) => {
      const t = await tx.transaction.create({
        data: {
          customerId,
          type: 'PAYMENT',
          date: dateObj,
          amount,
          paymentMode,
          referenceNo: referenceNo || null,
          idempotencyKey,
          notes,
          createdById: req.user.id
        }
      });

      // Recompute balance
      await recomputeBalance(tx, customerId);
      return t;
    });

    // Write audit log
    await createAuditLog(prisma, {
      userId: req.user.id,
      action: 'CREATE',
      entity: 'Transaction',
      entityId: transaction.id,
      newValue: { type: 'PAYMENT', customerId, date, amount, paymentMode },
      ipAddress: req.ip
    });

    // Send payment confirmation notification to customer
    try {
      const formattedAmount = amount.toFixed(2);
      const businessName = process.env.BUSINESS_NAME || 'Muttai Distributors';
      const custMsg = `Dear ${customer.name}, we have received your payment of ₹${formattedAmount} via ${paymentMode} on ${date}. Thank you! - ${businessName}`;
      await sendNotification(prisma, {
        customerId,
        type: 'PAYMENT_RECEIVED',
        message: custMsg,
        recipient: customer.phone,
      });
    } catch (notifErr) {
      console.error('Failed to send payment notification:', notifErr.message);
    }

    return success(res, formatTransaction(transaction), null, 201);
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/transactions/:id/void
 */
router.post('/:id/void', authorize('ADMIN', 'MANAGER'), validate({ body: voidTransactionSchema }), async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const { id } = req.params;
    const { voidReason } = req.body;

    const existing = await prisma.transaction.findUnique({
      where: { id }
    });
    if (!existing) {
      return error(res, 'Transaction not found', 404);
    }
    if (existing.isVoid) {
      return error(res, 'Transaction is already voided', 400);
    }

    const updated = await prisma.$transaction(async (tx) => {
      const t = await tx.transaction.update({
        where: { id },
        data: {
          isVoid: true,
          voidReason,
          voidedById: req.user.id,
          voidedAt: new Date()
        }
      });

      // Recompute balance
      await recomputeBalance(tx, existing.customerId);
      return t;
    });

    // Write audit log
    await createAuditLog(prisma, {
      userId: req.user.id,
      action: 'VOID',
      entity: 'Transaction',
      entityId: id,
      oldValue: existing,
      newValue: { isVoid: true, voidReason },
      ipAddress: req.ip
    });

    return success(res, formatTransaction(updated));
  } catch (err) {
    next(err);
  }
});

export default router;
