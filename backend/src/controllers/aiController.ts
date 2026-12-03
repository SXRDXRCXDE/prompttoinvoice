import type { RequestHandler } from 'express';
import * as aiService from '../services/aiService';
import { UnauthorizedError } from '../utils/apiError';
import type { GenerateInvoicePromptInput } from '../validators/aiValidator';

export const generateInvoiceController: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required'));
    }

    const { prompt } = req.body as GenerateInvoicePromptInput;
    const invoiceDraft = await aiService.generateInvoiceDraft(prompt);

    res.status(200).json({
      success: true,
      data: { invoiceDraft },
    });
  } catch (err) {
    next(err);
  }
};
