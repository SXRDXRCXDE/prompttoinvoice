import type { RequestHandler } from 'express';
import prisma from '../lib/prisma';
import { UnauthorizedError } from '../utils/apiError';
import { verifyAuthToken } from '../utils/jwt';

/**
 * Verifies the Bearer JWT, loads fresh user data from the database
 * (omitting passwordHash), and attaches it to `req.user`.
 */
export const authMiddleware: RequestHandler = async (req, _res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(new UnauthorizedError('Authentication token is required'));
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      return next(new UnauthorizedError('Authentication token is required'));
    }

    const payload = verifyAuthToken(token);

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        createdAt: true,
      },
    });

    if (!user) {
      return next(new UnauthorizedError('User account not found'));
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};
