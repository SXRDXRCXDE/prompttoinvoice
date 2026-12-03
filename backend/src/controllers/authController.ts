import type { RequestHandler } from 'express';
import * as authService from '../services/authService';
import { UnauthorizedError } from '../utils/apiError';
import type { LoginInput, RegisterInput } from '../validators/authValidator';

export const registerController: RequestHandler = async (req, res, next) => {
  try {
    const result = await authService.register(req.body as RegisterInput);
    res.status(201).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

export const loginController: RequestHandler = async (req, res, next) => {
  try {
    const result = await authService.login(req.body as LoginInput);
    res.status(200).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
};

export const meController: RequestHandler = (req, res, next) => {
  if (!req.user) {
    return next(new UnauthorizedError('Authentication required'));
  }

  res.status(200).json({
    success: true,
    data: { user: req.user },
  });
};
