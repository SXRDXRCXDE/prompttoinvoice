import { z } from 'zod';

const DATA_IMAGE_URL_REGEX =
  /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/;

function normalizeNullableString(value: string | null | undefined): string | null {
  if (value == null) {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

function isValidHttpUrl(value: string, maxLength: number): boolean {
  if (value.length > maxLength) {
    return false;
  }
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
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

export const upsertBusinessProfileSchema = z.object({
  companyName: z
    .string()
    .trim()
    .min(1, 'Company name is required')
    .max(150, 'Company name must be at most 150 characters'),
  logo: z
    .string()
    .nullable()
    .optional()
    .transform(normalizeNullableString)
    .refine(
      (value) => {
        if (value === null) {
          return true;
        }
        if (value.startsWith('data:')) {
          return value.length <= 500_000 && DATA_IMAGE_URL_REGEX.test(value);
        }
        return isValidHttpUrl(value, 500);
      },
      'Logo must be a valid http(s) URL or base64 data image URL'
    ),
  address: optionalNullableText(500, 'Address'),
  email: z
    .string()
    .nullable()
    .optional()
    .transform(normalizeNullableString)
    .refine(
      (value) => value === null || emailSchema.safeParse(value).success,
      'Please provide a valid business email address'
    )
    .transform((value) => (value === null ? null : value.toLowerCase())),
  phone: optionalNullableText(50, 'Phone'),
  website: z
    .string()
    .nullable()
    .optional()
    .transform(normalizeNullableString)
    .refine(
      (value) => value === null || isValidHttpUrl(value, 500),
      'Website must be a valid http(s) URL'
    ),
  currency: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, 'Currency must be a 3-letter ISO code (e.g. USD)')
    .optional()
    .default('USD'),
  taxId: optionalNullableText(100, 'Tax ID'),
  paymentDetails: optionalNullableText(2000, 'Payment details'),
});

export type UpsertBusinessProfileInput = z.infer<typeof upsertBusinessProfileSchema>;
