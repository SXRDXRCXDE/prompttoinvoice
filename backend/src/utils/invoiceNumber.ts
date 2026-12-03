import prisma from '../lib/prisma';
import { BadRequestError, ConflictError } from './apiError';

export function normalizeInvoiceNumber(invoiceNumber: string): string {
  return invoiceNumber.trim();
}

export async function isInvoiceNumberAvailable(
  userId: string,
  invoiceNumber: string,
  excludeInvoiceId?: string
): Promise<boolean> {
  const normalized = normalizeInvoiceNumber(invoiceNumber);
  if (!normalized) {
    return false;
  }

  const existing = await prisma.invoice.findFirst({
    where: {
      userId,
      invoiceNumber: normalized,
      ...(excludeInvoiceId ? { NOT: { id: excludeInvoiceId } } : {}),
    },
    select: { id: true },
  });

  return existing === null;
}

export async function assertUniqueInvoiceNumber(
  userId: string,
  invoiceNumber: string,
  excludeInvoiceId?: string
): Promise<string> {
  const normalized = normalizeInvoiceNumber(invoiceNumber);
  if (!normalized) {
    throw new BadRequestError('Invoice number cannot be empty');
  }

  const available = await isInvoiceNumberAvailable(userId, normalized, excludeInvoiceId);
  if (!available) {
    throw new ConflictError(`Invoice number "${normalized}" already exists`);
  }

  return normalized;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Generates the next sequential per-user invoice number (`INV-YYYY-0001`).
 */
export async function generateNextInvoiceNumber(
  userId: string,
  referenceDate: Date = new Date()
): Promise<string> {
  const year = referenceDate.getUTCFullYear();
  const prefix = `INV-${year}-`;
  const pattern = new RegExp(`^${escapeRegExp(prefix)}(\\d+)$`);

  const existingInvoices = await prisma.invoice.findMany({
    where: {
      userId,
      invoiceNumber: { startsWith: prefix },
    },
    select: { invoiceNumber: true },
  });

  let maxSeq = 0;
  for (const row of existingInvoices) {
    const match = pattern.exec(row.invoiceNumber);
    if (match) {
      const parsed = Number.parseInt(match[1], 10);
      if (Number.isSafeInteger(parsed) && parsed > maxSeq) {
        maxSeq = parsed;
      }
    }
  }

  let nextSeq = maxSeq + 1;
  // Loop defensively in case a concurrent insert took the candidate number.
  for (;;) {
    const candidate = `${prefix}${String(nextSeq).padStart(4, '0')}`;
    const available = await isInvoiceNumberAvailable(userId, candidate);
    if (available) {
      return candidate;
    }
    nextSeq += 1;
  }
}
