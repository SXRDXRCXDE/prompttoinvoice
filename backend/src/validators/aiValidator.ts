import { z } from 'zod';

function normalizeNullableString(value: string | null | undefined): string | null {
  if (value == null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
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

function isValidIsoDateOnly(dateOnly: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOnly);
  if (!match) {
    return false;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return (
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export const generateInvoicePromptSchema = z.object({
  prompt: z
    .string()
    .trim()
    .min(10, 'Prompt must be at least 10 characters')
    .max(4000, 'Prompt must be at most 4000 characters'),
});

export const aiGeneratedInvoiceSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Generated invoice title is required')
    .max(200, 'Generated invoice title must be at most 200 characters'),
  description: optionalNullableText(2000, 'Description'),
  currency: z
    .string()
    .nullable()
    .optional()
    .transform((value) => {
      const normalized = normalizeNullableString(value);
      return normalized === null ? null : normalized.toUpperCase();
    })
    .refine(
      (value) => value === null || /^[A-Z]{3}$/.test(value),
      'Currency must be a 3-letter ISO code'
    ),
  dueDate: z
    .string()
    .nullable()
    .optional()
    .transform((value) => {
      const normalized = normalizeNullableString(value);
      if (normalized === null) {
        return null;
      }
      const datePrefixMatch = /^(\d{4}-\d{2}-\d{2})(?:T.*)?$/.exec(normalized);
      return datePrefixMatch ? datePrefixMatch[1] : normalized;
    })
    .refine(
      (value) => value === null || isValidIsoDateOnly(value),
      'Due date must be a valid YYYY-MM-DD date'
    ),
  paymentTerms: optionalNullableText(500, 'Payment terms'),
  notes: optionalNullableText(2000, 'Notes'),
  taxRate: z
    .union([z.number(), z.string(), z.null()])
    .optional()
    .transform((value) => {
      if (value === undefined || value === null) {
        return null;
      }
      if (typeof value === 'string') {
        const trimmed = value.trim();
        if (trimmed === '') {
          return null;
        }
        return Number(trimmed);
      }
      return value;
    })
    .refine(
      (value) =>
        value === null || (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100),
      'Tax rate must be between 0 and 100'
    ),
  items: z
    .array(
      z.object({
        description: z
          .string()
          .trim()
          .min(1, 'Item description is required')
          .max(300, 'Item description must be at most 300 characters'),
        quantity: z.number().finite().positive('Item quantity must be greater than 0'),
        unitPrice: z.number().finite().min(0, 'Item unitPrice cannot be negative'),
      })
    )
    .min(1, 'Generated invoice must contain at least one item')
    .max(100, 'Generated invoice cannot exceed 100 items'),
});

export type GenerateInvoicePromptInput = z.infer<typeof generateInvoicePromptSchema>;
export type AiGeneratedInvoiceRaw = z.infer<typeof aiGeneratedInvoiceSchema>;
