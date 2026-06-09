import { Router } from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { updateConfigSchema } from '../utils/validators.js';
import { success } from '../utils/helpers.js';
import { createAuditLog } from '../services/auditService.js';

const router = Router();
router.use(authenticate);
router.use(authorize('ADMIN'));

router.get('/', async (req, res, next) => {
  try {
    const configs = await req.app.locals.prisma.systemConfig.findMany();
    const result = {};
    configs.forEach(c => { result[c.key] = c.value; });
    return success(res, result);
  } catch (err) { next(err); }
});

router.put('/', validate({ body: updateConfigSchema }), async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const { key, value } = req.body;
    const config = await prisma.systemConfig.upsert({
      where: { key }, update: { value }, create: { key, value },
    });
    await createAuditLog(prisma, { userId: req.user.id, action: 'UPDATE_CONFIG', entity: 'SystemConfig', entityId: config.id, newValue: { key, value }, ipAddress: req.ip });
    return success(res, config);
  } catch (err) { next(err); }
});

export default router;
