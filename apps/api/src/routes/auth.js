import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { validate } from '../middleware/validate.js';
import { authenticate } from '../middleware/auth.js';
import { loginSchema, refreshSchema } from '../utils/validators.js';
import { success, error, AppError } from '../utils/helpers.js';
import { createAuditLog } from '../services/auditService.js';

const router = Router();

// Store refresh tokens (in production, use Redis or DB)
const refreshTokens = new Map();

/**
 * POST /api/auth/login
 */
router.post('/login', validate({ body: loginSchema }), async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const prisma = req.app.locals.prisma;

    const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
    if (!user || !user.isActive) {
      return error(res, 'Invalid email or password', 401);
    }

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return error(res, 'Invalid email or password', 401);
    }

    const payload = { id: user.id, email: user.email, role: user.role, name: user.name };

    const accessToken = jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
      expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m',
    });

    const refreshToken = jwt.sign({ id: user.id }, process.env.JWT_REFRESH_SECRET, {
      expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d',
    });

    // Store refresh token (rotation: single-use)
    refreshTokens.set(refreshToken, { userId: user.id, used: false });

    await createAuditLog(prisma, {
      userId: user.id,
      action: 'LOGIN',
      entity: 'User',
      entityId: user.id,
      ipAddress: req.ip,
    });

    return success(res, {
      accessToken,
      refreshToken,
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/refresh
 */
router.post('/refresh', validate({ body: refreshSchema }), async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    const prisma = req.app.locals.prisma;

    // Check if token exists and hasn't been used (rotation)
    const stored = refreshTokens.get(refreshToken);
    if (!stored) {
      return error(res, 'Invalid refresh token', 401);
    }

    if (stored.used) {
      // Token reuse detected — possible theft. Invalidate all tokens for this user.
      for (const [key, val] of refreshTokens.entries()) {
        if (val.userId === stored.userId) refreshTokens.delete(key);
      }
      return error(res, 'Refresh token already used. All sessions revoked.', 401);
    }

    // Mark as used
    stored.used = true;

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    } catch {
      refreshTokens.delete(refreshToken);
      return error(res, 'Refresh token expired', 401);
    }

    const user = await prisma.user.findUnique({ where: { id: decoded.id } });
    if (!user || !user.isActive) {
      return error(res, 'User not found or inactive', 401);
    }

    const payload = { id: user.id, email: user.email, role: user.role, name: user.name };

    const newAccessToken = jwt.sign(payload, process.env.JWT_ACCESS_SECRET, {
      expiresIn: process.env.JWT_ACCESS_EXPIRY || '15m',
    });

    const newRefreshToken = jwt.sign({ id: user.id }, process.env.JWT_REFRESH_SECRET, {
      expiresIn: process.env.JWT_REFRESH_EXPIRY || '7d',
    });

    refreshTokens.set(newRefreshToken, { userId: user.id, used: false });

    // Clean up old token after a delay
    setTimeout(() => refreshTokens.delete(refreshToken), 60000);

    return success(res, { accessToken: newAccessToken, refreshToken: newRefreshToken });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/auth/logout
 */
router.post('/logout', authenticate, async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) {
      refreshTokens.delete(refreshToken);
    }

    await createAuditLog(req.app.locals.prisma, {
      userId: req.user.id,
      action: 'LOGOUT',
      entity: 'User',
      entityId: req.user.id,
      ipAddress: req.ip,
    });

    return success(res, { message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/auth/me
 */
router.get('/me', authenticate, async (req, res, next) => {
  try {
    const prisma = req.app.locals.prisma;
    const user = await prisma.user.findUnique({
      where: { id: req.user.id },
      select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true },
    });
    if (!user) return error(res, 'User not found', 404);
    return success(res, user);
  } catch (err) {
    next(err);
  }
});

export default router;
