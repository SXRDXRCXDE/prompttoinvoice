import type { RequestHandler } from 'express';
import * as invoiceService from '../services/invoiceService';
import { UnauthorizedError } from '../utils/apiError';
import type {
  CreateInvoiceInput,
  InvoiceIdParam,
  ListInvoicesQuery,
  UpdateInvoiceInput,
  UpdateInvoiceStatusInput,
} from '../validators/invoiceValidator';

export const listInvoicesController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const invoices = await invoiceService.listInvoices(
      req.user.id,
      req.query as ListInvoicesQuery
    );
    res.status(200).json({
      success: true,
      data: { invoices },
    });
  } catch (err) {
    next(err);
  }
};

export const getInvoiceByIdController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const { id } = req.params as InvoiceIdParam;
    const invoice = await invoiceService.getInvoiceById(req.user.id, id);
    res.status(200).json({
      success: true,
      data: { invoice },
    });
  } catch (err) {
    next(err);
  }
};

export const createInvoiceController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const invoice = await invoiceService.createInvoice(
      req.user.id,
      req.body as CreateInvoiceInput
    );
    res.status(201).json({
      success: true,
      data: { invoice },
    });
  } catch (err) {
    next(err);
  }
};

export const updateInvoiceController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const { id } = req.params as InvoiceIdParam;
    const invoice = await invoiceService.updateInvoice(
      req.user.id,
      id,
      req.body as UpdateInvoiceInput
    );
    res.status(200).json({
      success: true,
      data: { invoice },
    });
  } catch (err) {
    next(err);
  }
};

export const updateInvoiceStatusController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const { id } = req.params as InvoiceIdParam;
    const { status } = req.body as UpdateInvoiceStatusInput;
    const invoice = await invoiceService.updateInvoiceStatus(req.user.id, id, status);
    res.status(200).json({
      success: true,
      data: { invoice },
    });
  } catch (err) {
    next(err);
  }
};

export const deleteInvoiceController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const { id } = req.params as InvoiceIdParam;
    await invoiceService.deleteInvoice(req.user.id, id);
    res.status(200).json({
      success: true,
      data: { message: 'Invoice deleted successfully' },
    });
  } catch (err) {
    next(err);
  }
};
