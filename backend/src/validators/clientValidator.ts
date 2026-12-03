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

const emailSchema = z.string().email('Please provide a valid email address');

export const clientIdParamSchema = z.object({
  id: z.string().uuid('Invalid client ID format'),
});

export const listClientsQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .max(150)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
});

const clientPayloadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Client name is required')
    .max(150, 'Client name must be at most 150 characters'),
  email: z
    .string()
    .nullable()
    .optional()
    .transform(normalizeNullableString)
    .refine(
      (value) => value === null || emailSchema.safeParse(value).success,
      'Please provide a valid client email address'
    )
    .transform((value) => (value === null ? null : value.toLowerCase())),
  phone: optionalNullableText(50, 'Phone'),
  address: optionalNullableText(500, 'Address'),
  country: optionalNullableText(100, 'Country'),
  notes: optionalNullableText(2000, 'Notes'),
});

export const createClientSchema = clientPayloadSchema;
export const updateClientSchema = clientPayloadSchema;

export type ClientIdParam = z.infer<typeof clientIdParamSchema>;
export type ListClientsQuery = z.infer<typeof listClientsQuerySchema>;
export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
