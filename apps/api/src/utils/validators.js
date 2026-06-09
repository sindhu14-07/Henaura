import { z } from 'zod';

// --- Auth ---
export const loginSchema = z.object({
  email: z.string().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

// --- Customer ---
export const createCustomerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  phone: z.string().regex(/^\+91\d{10}$/, 'Phone must be +91 followed by 10 digits'),
  location: z.string().max(200).optional(),
  address: z.string().max(500).optional(),
  maxBalanceLimit: z.number().min(0, 'Balance limit cannot be negative').default(0),
  notes: z.string().max(1000).optional(),
});

export const updateCustomerSchema = createCustomerSchema.partial();

// --- Transaction: Sale ---
export const createSaleSchema = z.object({
  customerId: z.string().uuid('Valid customer ID required'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  trays: z.number().int('Trays must be whole number').min(1, 'Minimum 1 tray'),
  neccRate: z.number().positive('NECC rate must be > 0'),
  rateAdjustment: z.number().min(-50).max(50).default(0),
  notes: z.string().max(1000).optional(),
  idempotencyKey: z.string().uuid().optional(),
  confirmDuplicate: z.boolean().default(false),
});

// --- Transaction: Payment ---
export const createPaymentSchema = z.object({
  customerId: z.string().uuid('Valid customer ID required'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  amount: z.number().positive('Amount must be > 0'),
  paymentMode: z.enum(['CASH', 'CHEQUE', 'BANK_TRANSFER', 'UPI', 'OTHER'], {
    required_error: 'Payment mode is required',
  }),
  referenceNo: z.string().max(100).optional(),
  notes: z.string().max(1000).optional(),
  idempotencyKey: z.string().uuid().optional(),
  confirmAdvance: z.boolean().default(false),
});

// --- Void Transaction ---
export const voidTransactionSchema = z.object({
  voidReason: z.string().min(1, 'Void reason is required').max(500),
});

// --- NECC Rate ---
export const createNeccRateSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  rate: z.number().positive('Rate must be > 0'),
  source: z.string().max(100).default('manual'),
});

// --- User Management ---
export const createUserSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  email: z.string().email('Valid email required'),
  phone: z.string().regex(/^\+91\d{10}$/, 'Phone must be +91 followed by 10 digits'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[a-zA-Z]/, 'Password must contain letters')
    .regex(/[0-9]/, 'Password must contain numbers'),
  role: z.enum(['ADMIN', 'MANAGER', 'WORKER']),
});

export const updateUserSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  phone: z.string().regex(/^\+91\d{10}$/).optional(),
  role: z.enum(['ADMIN', 'MANAGER', 'WORKER']).optional(),
  isActive: z.boolean().optional(),
  password: z.string()
    .min(8)
    .regex(/[a-zA-Z]/)
    .regex(/[0-9]/)
    .optional(),
});

// --- System Config ---
export const updateConfigSchema = z.object({
  key: z.string().min(1),
  value: z.string().min(1),
});

// --- Query Params ---
export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sortBy: z.string().default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

export const dateRangeSchema = z.object({
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const customerFilterSchema = z.object({
  search: z.string().optional(),
  isActive: z.string().transform(v => v === 'true').optional(),
  hasOverdue: z.string().transform(v => v === 'true').optional(),
});
