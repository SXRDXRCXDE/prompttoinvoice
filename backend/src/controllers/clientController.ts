import type { RequestHandler } from 'express';
import * as clientService from '../services/clientService';
import { UnauthorizedError } from '../utils/apiError';
import type {
  ClientIdParam,
  CreateClientInput,
  ListClientsQuery,
  UpdateClientInput,
} from '../validators/clientValidator';

export const listClientsController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const clients = await clientService.listClients(
      req.user.id,
      req.query as ListClientsQuery
    );
    res.status(200).json({
      success: true,
      data: { clients },
    });
  } catch (err) {
    next(err);
  }
};

export const getClientByIdController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const { id } = req.params as ClientIdParam;
    const client = await clientService.getClientById(req.user.id, id);
    res.status(200).json({
      success: true,
      data: { client },
    });
  } catch (err) {
    next(err);
  }
};

export const createClientController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const client = await clientService.createClient(
      req.user.id,
      req.body as CreateClientInput
    );
    res.status(201).json({
      success: true,
      data: { client },
    });
  } catch (err) {
    next(err);
  }
};

export const updateClientController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const { id } = req.params as ClientIdParam;
    const client = await clientService.updateClient(
      req.user.id,
      id,
      req.body as UpdateClientInput
    );
    res.status(200).json({
      success: true,
      data: { client },
    });
  } catch (err) {
    next(err);
  }
};

export const deleteClientController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const { id } = req.params as ClientIdParam;
    await clientService.deleteClient(req.user.id, id);
    res.status(200).json({
      success: true,
      data: { message: 'Client deleted successfully' },
    });
  } catch (err) {
    next(err);
  }
};
