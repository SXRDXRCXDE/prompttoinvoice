import { Router } from 'express';
import { getDashboardController } from '../controllers/dashboardController';
import { activeUserMiddleware } from '../middleware/activeUserMiddleware';
import { authMiddleware } from '../middleware/authMiddleware';

const dashboardRoutes = Router();

dashboardRoutes.use(authMiddleware, activeUserMiddleware);

dashboardRoutes.get('/', getDashboardController);

export default dashboardRoutes;
