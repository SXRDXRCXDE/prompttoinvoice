import { z } from 'zod';

function emptyToUndefined(value: unknown): unknown {
  if (typeof value === 'string' && value.trim() === '') {
    return undefined;
  }
  return value;
}

export const adminUserIdParamSchema = z.object({
  id: z.string().uuid('Invalid user ID format'),
});

export const listAdminUsersQuerySchema = z.object({
  search: z
    .string()
    .trim()
    .max(150)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  status: z.preprocess(emptyToUndefined, z.enum(['active', 'blocked']).optional()),
});

export const updateUserStatusSchema = z.object({
  isActive: z.boolean(),
});

export type AdminUserIdParam = z.infer<typeof adminUserIdParamSchema>;
export type ListAdminUsersQuery = z.infer<typeof listAdminUsersQuerySchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
