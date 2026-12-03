import { Router } from 'express';
import {
  getBusinessProfileController,
  upsertBusinessProfileController,
} from '../controllers/businessController';
import { activeUserMiddleware } from '../middleware/activeUserMiddleware';
import { authMiddleware } from '../middleware/authMiddleware';
import { validateMiddleware } from '../middleware/validateMiddleware';
import { upsertBusinessProfileSchema } from '../validators/businessValidator';

const businessRoutes = Router();

businessRoutes.use(authMiddleware, activeUserMiddleware);

businessRoutes.get('/', getBusinessProfileController);
businessRoutes.put(
  '/',
  validateMiddleware({ body: upsertBusinessProfileSchema }),
  upsertBusinessProfileController
);

export default businessRoutes;
