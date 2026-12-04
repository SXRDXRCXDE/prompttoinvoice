import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters'),
  GEMINI_API_KEY: z.string().min(1, 'GEMINI_API_KEY is required'),
  GEMINI_MODEL: z.string().trim().min(1).default('gemini-3.5-flash-lite'),
  CLIENT_URL: z.string().url('CLIENT_URL must be a valid URL'),
});

export type Env = z.infer<typeof envSchema>;

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const formattedIssues = parsedEnv.error.issues
    .map((issue) => {
      const key = issue.path.join('.') || 'ENV';
      return `- ${key}: ${issue.message}`;
    })
    .join('\n');

  throw new Error(`Invalid environment configuration:\n${formattedIssues}`);
}

export const env: Env = parsedEnv.data;
