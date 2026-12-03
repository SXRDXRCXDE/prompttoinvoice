import type { RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../utils/apiError';

/**
 * Rejects requests from blocked accounts (`isActive === false`).
 */
export const activeUserMiddleware: RequestHandler = (req, _res, next) => {
  if (!req.user) {
    return next(new UnauthorizedError('Authentication required'));
  }

  if (!req.user.isActive) {
    return next(new ForbiddenError('Account is blocked. Access denied.'));
  }

  next();
};
