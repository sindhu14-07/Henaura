import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createNeccRateSchema } from '../utils/validators.js';
import { success, error, formatDecimal } from '../utils/helpers.js';
import { createAuditLog } from '../services/auditService.js';

const router = Router();
router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const { startDate, endDate, limit = 30 } = req.query;
    const where = {};
    if (startDate || endDate) {
      where.date = {};
      if (startDate) where.date.gte = new Date(startDate);
      if (endDate) where.date.lte = new Date(endDate);
    }
    const rates = await prisma.neccRate.findMany({
      where, orderBy: { date: 'desc' }, take: Math.min(100, parseInt(limit)),
    });
    return success(res, rates.map(r => ({ ...r, rate: formatDecimal(r.rate) })));
  } catch (err) { next(err); }
});

router.get('/today', async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const today = new Date(); today.setUTCHours(0,0,0,0);
    const rate = await prisma.neccRate.findUnique({ where: { date: today } });
    if (!rate) return success(res, null, { warning: 'No NECC rate set for today' });
    return success(res, { ...rate, rate: formatDecimal(rate.rate) });
  } catch (err) { next(err); }
});

router.post('/', authorize('ADMIN', 'MANAGER'), validate({ body: createNeccRateSchema }), async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const { date, rate: rateVal, source } = req.body;
    const dateObj = new Date(date); dateObj.setUTCHours(0,0,0,0);
    const neccRate = await prisma.neccRate.upsert({
      where: { date: dateObj },
      update: { rate: rateVal, source },
      create: { date: dateObj, rate: rateVal, source },
    });
    await createAuditLog(prisma, { userId: req.user.id, action: 'UPSERT', entity: 'NeccRate', entityId: neccRate.id, newValue: { date, rate: rateVal }, ipAddress: req.ip });
    return success(res, { ...neccRate, rate: formatDecimal(neccRate.rate) }, null, 201);
  } catch (err) { next(err); }
});

export default router;
