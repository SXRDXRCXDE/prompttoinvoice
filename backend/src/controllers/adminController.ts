import type { RequestHandler } from 'express';
import * as adminService from '../services/adminService';
import { UnauthorizedError } from '../utils/apiError';
import type {
  AdminUserIdParam,
  ListAdminUsersQuery,
  UpdateUserStatusInput,
} from '../validators/adminValidator';

export const getAdminDashboardController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const dashboard = await adminService.getAdminDashboard();
    res.status(200).json({
      success: true,
      data: { dashboard },
    });
  } catch (err) {
    next(err);
  }
};

export const listAdminUsersController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const users = await adminService.listUsers(req.query as ListAdminUsersQuery);
    res.status(200).json({
      success: true,
      data: { users },
    });
  } catch (err) {
    next(err);
  }
};

export const getAdminUserByIdController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const { id } = req.params as AdminUserIdParam;
    const user = await adminService.getUserById(id);
    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
};

export const updateAdminUserStatusController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const { id } = req.params as AdminUserIdParam;
    const { isActive } = req.body as UpdateUserStatusInput;
    const user = await adminService.updateUserStatus(req.user.id, id, isActive);

    res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (err) {
    next(err);
  }
};
