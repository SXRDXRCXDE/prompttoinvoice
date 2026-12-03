import { Router } from 'express';
import { generateInvoiceController } from '../controllers/aiController';
import { activeUserMiddleware } from '../middleware/activeUserMiddleware';
import { authMiddleware } from '../middleware/authMiddleware';
import { validateMiddleware } from '../middleware/validateMiddleware';
import { generateInvoicePromptSchema } from '../validators/aiValidator';

const aiRoutes = Router();

aiRoutes.use(authMiddleware, activeUserMiddleware);

aiRoutes.post(
  '/generate-invoice',
  validateMiddleware({ body: generateInvoicePromptSchema }),
  generateInvoiceController
);

export default aiRoutes;
