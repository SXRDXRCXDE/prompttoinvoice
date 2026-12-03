import { Router } from 'express';
import {
  loginController,
  meController,
  registerController,
} from '../controllers/authController';
import { activeUserMiddleware } from '../middleware/activeUserMiddleware';
import { authMiddleware } from '../middleware/authMiddleware';
import { validateMiddleware } from '../middleware/validateMiddleware';
import { loginSchema, registerSchema } from '../validators/authValidator';

const authRoutes = Router();

authRoutes.post('/register', validateMiddleware({ body: registerSchema }), registerController);
authRoutes.post('/login', validateMiddleware({ body: loginSchema }), loginController);
authRoutes.get('/me', authMiddleware, activeUserMiddleware, meController);

export default authRoutes;
