/**
 * Balance Recomputation Service
 *
 * Recomputes customer balance atomically within a Prisma transaction.
 * Balance = Σ(non-voided sales) - Σ(non-voided payments)
 * Also computes oldest unpaid date using FIFO invoice matching.
 */

/**
 * Recompute balance for a customer — MUST be called within a prisma.$transaction
 * @param {PrismaClient} tx - Prisma transaction client
 * @param {string} customerId
 */
export async function recomputeBalance(tx, customerId) {
  // Get all non-voided transactions for this customer
  const transactions = await tx.transaction.findMany({
    where: { customerId, isVoid: false },
    orderBy: { date: 'asc' },
  });

  let totalSales = 0;
  let totalPayments = 0;
  let lastSaleDate = null;
  let lastPaymentDate = null;

  const sales = [];

  for (const t of transactions) {
    if (t.type === 'SALE') {
      const amount = parseFloat(t.saleTotal.toString());
      totalSales += amount;
      lastSaleDate = t.date;
      sales.push({ date: t.date, amount, remaining: amount });
    } else if (t.type === 'PAYMENT') {
      const amount = parseFloat(t.amount.toString());
      totalPayments += amount;
      lastPaymentDate = t.date;
    }
  }

  const balance = Math.round((totalSales - totalPayments) * 100) / 100;

  // FIFO: apply payments to oldest sales first to find oldest unpaid date
  let remainingPayments = totalPayments;
  let oldestUnpaidDate = null;

  for (const sale of sales) {
    if (remainingPayments >= sale.remaining) {
      remainingPayments -= sale.remaining;
      sale.remaining = 0;
    } else {
      sale.remaining -= remainingPayments;
      remainingPayments = 0;
    }

    if (sale.remaining > 0 && !oldestUnpaidDate) {
      oldestUnpaidDate = sale.date;
    }
  }

  // If balance <= 0, customer is not overdue
  if (balance <= 0) {
    oldestUnpaidDate = null;
  }

  // Upsert CustomerBalance
  await tx.customerBalance.upsert({
    where: { customerId },
    update: {
      balance,
      lastSaleDate,
      lastPaymentDate,
      oldestUnpaidDate,
    },
    create: {
      customerId,
      balance,
      lastSaleDate,
      lastPaymentDate,
      oldestUnpaidDate,
    },
  });

  return { balance, oldestUnpaidDate };
}
