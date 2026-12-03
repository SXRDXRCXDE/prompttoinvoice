import { Router } from 'express';
import {
  createClientController,
  deleteClientController,
  getClientByIdController,
  listClientsController,
  updateClientController,
} from '../controllers/clientController';
import { activeUserMiddleware } from '../middleware/activeUserMiddleware';
import { authMiddleware } from '../middleware/authMiddleware';
import { validateMiddleware } from '../middleware/validateMiddleware';
import {
  clientIdParamSchema,
  createClientSchema,
  listClientsQuerySchema,
  updateClientSchema,
} from '../validators/clientValidator';

const clientRoutes = Router();

clientRoutes.use(authMiddleware, activeUserMiddleware);

clientRoutes.get(
  '/',
  validateMiddleware({ query: listClientsQuerySchema }),
  listClientsController
);
clientRoutes.get(
  '/:id',
  validateMiddleware({ params: clientIdParamSchema }),
  getClientByIdController
);
clientRoutes.post(
  '/',
  validateMiddleware({ body: createClientSchema }),
  createClientController
);
clientRoutes.put(
  '/:id',
  validateMiddleware({ params: clientIdParamSchema, body: updateClientSchema }),
  updateClientController
);
clientRoutes.delete(
  '/:id',
  validateMiddleware({ params: clientIdParamSchema }),
  deleteClientController
);

export default clientRoutes;
