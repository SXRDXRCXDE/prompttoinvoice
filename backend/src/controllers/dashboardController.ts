import type { RequestHandler } from 'express';
import * as dashboardService from '../services/dashboardService';
import { UnauthorizedError } from '../utils/apiError';

export const getDashboardController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const dashboard = await dashboardService.getDashboardStats(req.user.id);
    res.status(200).json({
      success: true,
      data: { dashboard },
    });
  } catch (err) {
    next(err);
  }
};
