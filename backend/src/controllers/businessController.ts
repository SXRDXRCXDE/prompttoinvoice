import type { RequestHandler } from 'express';
import * as businessService from '../services/businessService';
import { UnauthorizedError } from '../utils/apiError';
import type { UpsertBusinessProfileInput } from '../validators/businessValidator';

export const getBusinessProfileController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const businessProfile = await businessService.getBusinessProfile(req.user.id);
    res.status(200).json({
      success: true,
      data: { businessProfile },
    });
  } catch (err) {
    next(err);
  }
};

export const upsertBusinessProfileController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const businessProfile = await businessService.upsertBusinessProfile(
      req.user.id,
      req.body as UpsertBusinessProfileInput
    );
    res.status(200).json({
      success: true,
      data: { businessProfile },
    });
  } catch (err) {
    next(err);
  }
};
