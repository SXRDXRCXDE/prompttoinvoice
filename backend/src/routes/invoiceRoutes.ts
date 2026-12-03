import { Router } from 'express';
import {
  createInvoiceController,
  deleteInvoiceController,
  getInvoiceByIdController,
  listInvoicesController,
  updateInvoiceController,
  updateInvoiceStatusController,
} from '../controllers/invoiceController';
import { activeUserMiddleware } from '../middleware/activeUserMiddleware';
import { authMiddleware } from '../middleware/authMiddleware';
import { validateMiddleware } from '../middleware/validateMiddleware';
import {
  createInvoiceSchema,
  invoiceIdParamSchema,
  listInvoicesQuerySchema,
  updateInvoiceSchema,
  updateInvoiceStatusSchema,
} from '../validators/invoiceValidator';

const invoiceRoutes = Router();

invoiceRoutes.use(authMiddleware, activeUserMiddleware);

invoiceRoutes.get(
  '/',
  validateMiddleware({ query: listInvoicesQuerySchema }),
  listInvoicesController
);
invoiceRoutes.get(
  '/:id',
  validateMiddleware({ params: invoiceIdParamSchema }),
  getInvoiceByIdController
);
invoiceRoutes.post(
  '/',
  validateMiddleware({ body: createInvoiceSchema }),
  createInvoiceController
);
invoiceRoutes.put(
  '/:id',
  validateMiddleware({ params: invoiceIdParamSchema, body: updateInvoiceSchema }),
  updateInvoiceController
);
invoiceRoutes.patch(
  '/:id/status',
  validateMiddleware({ params: invoiceIdParamSchema, body: updateInvoiceStatusSchema }),
  updateInvoiceStatusController
);
invoiceRoutes.delete(
  '/:id',
  validateMiddleware({ params: invoiceIdParamSchema }),
  deleteInvoiceController
);

export default invoiceRoutes;
