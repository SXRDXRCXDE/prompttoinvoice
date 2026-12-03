import type { Request, RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { ValidationError } from '../utils/apiError';

export interface ValidationSchemas {
  body?: ZodType;
  params?: ZodType;
  query?: ZodType;
}

interface ValidationIssueDetail {
  location: 'body' | 'params' | 'query';
  field: string;
  message: string;
}

/**
 * Validates request body, params, and query against provided Zod schemas
 * and replaces them with parsed values before passing control downstream.
 */
export function validateMiddleware(schemas: ValidationSchemas): RequestHandler {
  return (req, _res, next) => {
    const details: ValidationIssueDetail[] = [];

    let parsedBody: unknown;
    let parsedParams: unknown;
    let parsedQuery: unknown;

    if (schemas.body) {
      const result = schemas.body.safeParse(req.body);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            location: 'body',
            field: issue.path.join('.'),
            message: issue.message,
          });
        }
      } else {
        parsedBody = result.data;
      }
    }

    if (schemas.params) {
      const result = schemas.params.safeParse(req.params);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            location: 'params',
            field: issue.path.join('.'),
            message: issue.message,
          });
        }
      } else {
        parsedParams = result.data;
      }
    }

    if (schemas.query) {
      const result = schemas.query.safeParse(req.query);
      if (!result.success) {
        for (const issue of result.error.issues) {
          details.push({
            location: 'query',
            field: issue.path.join('.'),
            message: issue.message,
          });
        }
      } else {
        parsedQuery = result.data;
      }
    }

    if (details.length > 0) {
      return next(new ValidationError('Validation failed', details));
    }

    if (schemas.body) {
      req.body = parsedBody;
    }

    if (schemas.params) {
      req.params = parsedParams as Request['params'];
    }

    if (schemas.query) {
      // Express 5 defines `req.query` as a getter-only property on the prototype.
      Object.defineProperty(req, 'query', {
        value: parsedQuery,
        writable: true,
        enumerable: true,
        configurable: true,
      });
    }

    next();
  };
}
