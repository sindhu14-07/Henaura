import { error } from '../utils/helpers.js';

/**
 * Idempotency middleware for POST /transactions
 * Checks if a transaction with the same idempotency key already exists.
 * If so, returns the existing transaction instead of creating a duplicate.
 * Keys are valid for 24 hours.
 */
export function idempotency(req, res, next) {
  const key = req.body?.idempotencyKey || req.headers['idempotency-key'];
  if (!key) {
    return next(); // No key = no idempotency check
  }

  req.idempotencyKey = key;
  next();
}

/**
 * Check if idempotency key was already used (called within service)
 */
export async function checkIdempotencyKey(prisma, key) {
  if (!key) return null;

  const existing = await prisma.transaction.findUnique({
    where: { idempotencyKey: key },
  });

  if (existing) {
    const createdAt = new Date(existing.createdAt);
    const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    if (createdAt > twentyFourHoursAgo) {
      return existing; // Return existing within 24h window
    }
  }

  return null;
}
