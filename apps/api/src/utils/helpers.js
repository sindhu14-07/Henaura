/**
 * Standard API response envelope
 */
export function success(res, data, meta = null, status = 200) {
  const response = { success: true, data };
  if (meta) response.meta = meta;
  return res.status(status).json(response);
}

export function error(res, message, status = 400, details = null) {
  const response = { success: false, error: { message } };
  if (details) response.error.details = details;
  return res.status(status).json(response);
}

export class AppError extends Error {
  constructor(message, statusCode = 400, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;
  }
}

/**
 * Format Decimal values for JSON (Prisma returns Decimal objects)
 */
export function formatDecimal(val) {
  if (val === null || val === undefined) return null;
  return parseFloat(val.toString());
}

/**
 * Format a transaction object for API response
 */
export function formatTransaction(t) {
  return {
    ...t,
    neccRate: formatDecimal(t.neccRate),
    rateAdjustment: formatDecimal(t.rateAdjustment),
    effectiveRate: formatDecimal(t.effectiveRate),
    saleTotal: formatDecimal(t.saleTotal),
    amount: formatDecimal(t.amount),
  };
}

/**
 * Format customer with balance for API response
 */
export function formatCustomer(c) {
  return {
    ...c,
    maxBalanceLimit: formatDecimal(c.maxBalanceLimit),
    balance: c.balance ? {
      ...c.balance,
      balance: formatDecimal(c.balance.balance),
    } : null,
  };
}

/**
 * Get IST date (current date in IST timezone)
 */
export function getISTDate() {
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istTime = new Date(now.getTime() + istOffset);
  return istTime.toISOString().split('T')[0];
}

/**
 * Check if current IST time is within DND window (21:00-07:00)
 */
export function isDNDWindow() {
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  const istTime = new Date(now.getTime() + istOffset);
  const hour = istTime.getUTCHours();
  return hour >= 21 || hour < 7;
}

/**
 * Parse date string to Date object (date-only, no timezone issues)
 */
export function parseDate(dateStr) {
  const [year, month, day] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
}

/**
 * Calculate days between two dates
 */
export function daysBetween(date1, date2) {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  const diff = Math.abs(d2.getTime() - d1.getTime());
  return Math.floor(diff / (1000 * 60 * 60 * 24));
}
