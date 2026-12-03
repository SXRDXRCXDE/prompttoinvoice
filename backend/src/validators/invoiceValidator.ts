import { z } from 'zod';

function normalizeNullableString(value: string | null | undefined): string | null {
  if (value == null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function emptyToUndefined(value: unknown): unknown {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined;
  }
  return value;
}

function emptyToNull(value: unknown): unknown {
  if (value === undefined) {
    return undefined;
  }
  if (value === null) {
    return null;
  }
  if (typeof value === 'string' && value.trim() === '') {
    return null;
  }
  return value;
}

function optionalNullableText(maxLength: number, fieldName: string) {
  return z
    .string()
    .nullable()
    .optional()
    .transform(normalizeNullableString)
    .refine(
      (value) => value === null || value.length <= maxLength,
      `${fieldName} must be at most ${maxLength} characters`
    );
}

function parseFiniteDecimalInput(value: unknown): number {
  if (typeof value === 'number') {
    return value;
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return Number.NaN;
    }
    return Number(trimmed);
  }
  return Number.NaN;
}

function finiteNumberSchema(
  label: string,
  minValue: number,
  exclusiveMin: boolean,
  maxValue?: number
) {
  return z
    .union([z.number(), z.string()])
    .transform(parseFiniteDecimalInput)
    .refine((num) => Number.isFinite(num), `${label} must be a valid finite number`)
    .refine(
      (num) => (exclusiveMin ? num > minValue : num >= minValue),
      exclusiveMin
        ? `${label} must be greater than ${minValue}`
        : `${label} must be at least ${minValue}`
    )
    .refine(
      (num) => maxValue === undefined || num <= maxValue,
      `${label} must be at most ${maxValue}`
    );
}

function optionalDateSchema(label: string) {
  return z.preprocess(
    emptyToUndefined,
    z.coerce
      .date()
      .refine((date) => !Number.isNaN(date.getTime()), `${label} must be a valid date`)
      .optional()
  );
}

function optionalNullableDateSchema(label: string) {
  return z.preprocess(
    emptyToNull,
    z.union([
      z.null(),
      z.coerce
        .date()
        .refine((date) => !Number.isNaN(date.getTime()), `${label} must be a valid date`),
    ]).optional()
  );
}

export const invoiceIdParamSchema = z.object({
  id: z.string().uuid('Invalid invoice ID format'),
});

export const invoiceStatusSchema = z.enum(['DRAFT', 'SENT', 'PAID', 'OVERDUE']);

export const listInvoicesQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .max(150)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  status: z.preprocess(emptyToUndefined, invoiceStatusSchema.optional()),
  clientId: z.preprocess(
    emptyToUndefined,
    z.string().uuid('Invalid client ID filter').optional()
  ),
  sortBy: z
    .enum(['issueDate', 'dueDate', 'total', 'createdAt', 'invoiceNumber'])
    .optional()
    .default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).optional().default('desc'),
});

export const invoiceItemInputSchema = z.object({
  description: z
    .string()
    .trim()
    .min(1, 'Item description is required')
    .max(300, 'Item description must be at most 300 characters'),
  quantity: finiteNumberSchema('Item quantity', 0, true),
  unitPrice: finiteNumberSchema('Item unitPrice', 0, false),
});

const baseInvoiceFields = {
  clientId: z.string().uuid('Client ID must be a valid UUID'),
  invoiceNumber: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .min(1, 'Invoice number cannot be empty')
      .max(50, 'Invoice number must be at most 50 characters')
      .optional()
  ),
  title: z
    .string()
    .trim()
    .min(1, 'Invoice title is required')
    .max(200, 'Invoice title must be at most 200 characters'),
  description: optionalNullableText(2000, 'Description'),
  currency: z.preprocess(
    emptyToUndefined,
    z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z]{3}$/, 'Currency must be a 3-letter ISO code (e.g. USD)')
      .optional()
  ),
  issueDate: optionalDateSchema('Issue date'),
  dueDate: optionalNullableDateSchema('Due date'),
  paymentTerms: optionalNullableText(500, 'Payment terms'),
  notes: optionalNullableText(2000, 'Notes'),
  taxRate: z.preprocess(
    emptyToNull,
    z.union([z.null(), finiteNumberSchema('Tax rate', 0, false, 100)]).optional()
  ),
  tax: z.preprocess(
    emptyToNull,
    z.union([z.null(), finiteNumberSchema('Tax amount', 0, false)]).optional()
  ),
  items: z
    .array(invoiceItemInputSchema)
    .min(1, 'Invoice must have at least one item')
    .max(100, 'Invoice cannot exceed 100 items'),
};

export const createInvoiceSchema = z.object({
  ...baseInvoiceFields,
  status: z.preprocess(emptyToUndefined, invoiceStatusSchema.optional().default('DRAFT')),
});

export const updateInvoiceSchema = z.object({
  ...baseInvoiceFields,
  status: z.preprocess(emptyToUndefined, invoiceStatusSchema.optional()),
});

export const updateInvoiceStatusSchema = z.object({
  status: invoiceStatusSchema,
});

export type InvoiceIdParam = z.infer<typeof invoiceIdParamSchema>;
export type ListInvoicesQuery = z.infer<typeof listInvoicesQuerySchema>;
export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;
export type UpdateInvoiceInput = z.infer<typeof updateInvoiceSchema>;
export type UpdateInvoiceStatusInput = z.infer<typeof updateInvoiceStatusSchema>;
