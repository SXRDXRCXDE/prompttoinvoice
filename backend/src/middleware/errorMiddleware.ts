import { Prisma } from '@prisma/client';
import type { ErrorRequestHandler, NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { ApiError, NotFoundError } from '../utils/apiError';

export {
  ApiError,
  BadRequestError,
  ConflictError,
  ForbiddenError,
  InternalServerError,
  NotFoundError,
  UnauthorizedError,
  ValidationError,
} from '../utils/apiError';

interface ErrorResponsePayload {
  success: false;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

function sendErrorResponse(
  res: Response,
  statusCode: number,
  code: string,
  message: string,
  details?: unknown
): void {
  const payload: ErrorResponsePayload = {
    success: false,
    error: {
      code,
      message,
      ...(details !== undefined ? { details } : {}),
    },
  };

  res.status(statusCode).json(payload);
}

export function notFoundMiddleware(req: Request, _res: Response, next: NextFunction): void {
  next(new NotFoundError(`Route ${req.method} ${req.originalUrl} not found`));
}

export const errorMiddleware: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ApiError) {
    return sendErrorResponse(res, err.statusCode, err.code, err.message, err.details);
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      field: issue.path.join('.'),
      message: issue.message,
    }));
    return sendErrorResponse(res, 400, 'VALIDATION_ERROR', 'Validation failed', details);
  }

  if (
    err instanceof SyntaxError &&
    'status' in err &&
    (err as { status?: number }).status === 400 &&
    'body' in err
  ) {
    return sendErrorResponse(res, 400, 'INVALID_JSON', 'Malformed JSON request body');
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      return sendErrorResponse(
        res,
        409,
        'CONFLICT',
        'A record with this unique value already exists'
      );
    }

    if (err.code === 'P2025') {
      return sendErrorResponse(res, 404, 'NOT_FOUND', 'Requested resource was not found');
    }

    if (err.code === 'P2003') {
      return sendErrorResponse(
        res,
        409,
        'FOREIGN_KEY_CONSTRAINT',
        'Operation violates a related record constraint'
      );
    }
  }

  console.error('[errorMiddleware]', err);
  return sendErrorResponse(res, 500, 'INTERNAL_SERVER_ERROR', 'Internal server error');
};
