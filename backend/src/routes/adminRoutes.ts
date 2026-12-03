import { Role } from '@prisma/client';
import { Router } from 'express';
import {
  getAdminDashboardController,
  getAdminUserByIdController,
  listAdminUsersController,
  updateAdminUserStatusController,
} from '../controllers/adminController';
import { activeUserMiddleware } from '../middleware/activeUserMiddleware';
import { authMiddleware } from '../middleware/authMiddleware';
import { roleMiddleware } from '../middleware/roleMiddleware';
import { validateMiddleware } from '../middleware/validateMiddleware';
import {
  adminUserIdParamSchema,
  listAdminUsersQuerySchema,
  updateUserStatusSchema,
} from '../validators/adminValidator';

const adminRoutes = Router();

adminRoutes.use(authMiddleware, activeUserMiddleware, roleMiddleware([Role.ADMIN]));

adminRoutes.get('/dashboard', getAdminDashboardController);
adminRoutes.get(
  '/users',
  validateMiddleware({ query: listAdminUsersQuerySchema }),
  listAdminUsersController
);
adminRoutes.get(
  '/users/:id',
  validateMiddleware({ params: adminUserIdParamSchema }),
  getAdminUserByIdController
);
adminRoutes.patch(
  '/users/:id/status',
  validateMiddleware({ params: adminUserIdParamSchema, body: updateUserStatusSchema }),
  updateAdminUserStatusController
);

export default adminRoutes;
