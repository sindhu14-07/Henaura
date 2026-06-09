import { Router } from 'express';
import bcrypt from 'bcrypt';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { createUserSchema, updateUserSchema } from '../utils/validators.js';
import { success, error } from '../utils/helpers.js';
import { createAuditLog } from '../services/auditService.js';

const router = Router();
router.use(authenticate);
router.use(authorize('ADMIN'));

router.get('/', async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const users = await prisma.user.findMany({
      select: { id: true, name: true, email: true, phone: true, role: true, isActive: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    return success(res, users);
  } catch (err) { next(err); }
});

router.post('/', validate({ body: createUserSchema }), async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const { name, email, phone, password, role } = req.body;
    const passwordHash = await bcrypt.hash(password, 12);
    const user = await prisma.user.create({
      data: { name, email, phone, passwordHash, role },
      select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true },
    });
    await createAuditLog(prisma, { userId: req.user.id, action: 'CREATE', entity: 'User', entityId: user.id, newValue: { name, email, role }, ipAddress: req.ip });
    return success(res, user, null, 201);
  } catch (err) { next(err); }
});

router.put('/:id', validate({ body: updateUserSchema }), async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const data = { ...req.body };
    if (data.password) { data.passwordHash = await bcrypt.hash(data.password, 12); delete data.password; }
    const user = await prisma.user.update({
      where: { id: req.params.id }, data,
      select: { id: true, name: true, email: true, phone: true, role: true, isActive: true },
    });
    await createAuditLog(prisma, { userId: req.user.id, action: 'UPDATE', entity: 'User', entityId: req.params.id, newValue: req.body, ipAddress: req.ip });
    return success(res, user);
  } catch (err) { next(err); }
});

router.delete('/:id', async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    if (req.params.id === req.user.id) return error(res, 'Cannot delete yourself', 400);
    await prisma.user.update({ where: { id: req.params.id }, data: { isActive: false } });
    await createAuditLog(prisma, { userId: req.user.id, action: 'DEACTIVATE', entity: 'User', entityId: req.params.id, ipAddress: req.ip });
    return success(res, { message: 'User deactivated' });
  } catch (err) { next(err); }
});

export default router;
