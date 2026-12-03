import { InvoiceStatus, Prisma } from '@prisma/client';
import prisma from '../lib/prisma';
import { BadRequestError } from './apiError';

export type DecimalInput = number | string | Prisma.Decimal;

export interface RawInvoiceItemInput {
  description: string;
  quantity: DecimalInput;
  unitPrice: DecimalInput;
}

export interface CalculatedInvoiceItem {
  description: string;
  quantity: Prisma.Decimal;
  unitPrice: Prisma.Decimal;
  amount: Prisma.Decimal;
}

export interface InvoiceTotalsInput {
  items: RawInvoiceItemInput[];
  taxRate?: DecimalInput | null;
  taxAmount?: DecimalInput | null;
}

export interface CalculatedInvoiceTotals {
  items: CalculatedInvoiceItem[];
  subtotal: Prisma.Decimal;
  taxRate: Prisma.Decimal | null;
  tax: Prisma.Decimal;
  total: Prisma.Decimal;
}

const ROUND_MODE = Prisma.Decimal.ROUND_HALF_UP;

function toDecimal(value: DecimalInput, fieldName: string): Prisma.Decimal {
  try {
    const decimal = new Prisma.Decimal(value);
    if (!decimal.isFinite()) {
      throw new BadRequestError(`${fieldName} must be a finite number`);
    }
    return decimal;
  } catch (err) {
    if (err instanceof BadRequestError) {
      throw err;
    }
    throw new BadRequestError(`${fieldName} must be a valid decimal number`);
  }
}

/**
 * Calculates line item amounts, subtotal, tax, and total deterministically
 * using fixed-precision Decimal arithmetic (ROUND_HALF_UP to 2 decimal places).
 */
export function calculateInvoiceTotals(input: InvoiceTotalsInput): CalculatedInvoiceTotals {
  if (!Array.isArray(input.items) || input.items.length === 0) {
    throw new BadRequestError('Invoice must contain at least one item');
  }

  let subtotal = new Prisma.Decimal('0.00');
  const calculatedItems: CalculatedInvoiceItem[] = input.items.map((item, index) => {
    const description = item.description?.trim() ?? '';
    if (!description) {
      throw new BadRequestError(`Item #${index + 1} description is required`);
    }

    const quantity = toDecimal(item.quantity, `Item #${index + 1} quantity`).toDecimalPlaces(
      2,
      ROUND_MODE
    );
    if (quantity.lte(0)) {
      throw new BadRequestError(`Item #${index + 1} quantity must be greater than 0`);
    }

    const unitPrice = toDecimal(item.unitPrice, `Item #${index + 1} unitPrice`).toDecimalPlaces(
      2,
      ROUND_MODE
    );
    if (unitPrice.lt(0)) {
      throw new BadRequestError(`Item #${index + 1} unitPrice cannot be negative`);
    }

    const amount = quantity.mul(unitPrice).toDecimalPlaces(2, ROUND_MODE);
    subtotal = subtotal.add(amount).toDecimalPlaces(2, ROUND_MODE);

    return {
      description,
      quantity,
      unitPrice,
      amount,
    };
  });

  let taxRate: Prisma.Decimal | null = null;
  let tax = new Prisma.Decimal('0.00');

  if (input.taxRate !== undefined && input.taxRate !== null) {
    const parsedRate = toDecimal(input.taxRate, 'taxRate').toDecimalPlaces(2, ROUND_MODE);
    if (parsedRate.lt(0) || parsedRate.gt(100)) {
      throw new BadRequestError('taxRate must be between 0 and 100');
    }
    taxRate = parsedRate;
    tax = subtotal.mul(taxRate).div(100).toDecimalPlaces(2, ROUND_MODE);
  } else if (input.taxAmount !== undefined && input.taxAmount !== null) {
    const parsedTax = toDecimal(input.taxAmount, 'taxAmount').toDecimalPlaces(2, ROUND_MODE);
    if (parsedTax.lt(0)) {
      throw new BadRequestError('taxAmount cannot be negative');
    }
    tax = parsedTax;
  }

  const total = subtotal.add(tax).toDecimalPlaces(2, ROUND_MODE);

  return {
    items: calculatedItems,
    subtotal,
    taxRate,
    tax,
    total,
  };
}

export function getStartOfUtcDay(date: Date = new Date()): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

/**
 * An invoice is overdue only when it is unpaid in an active/overdue state (SENT or OVERDUE)
 * and its dueDate is strictly before the start of the reference UTC day.
 */
export function isInvoiceOverdue(
  status: InvoiceStatus,
  dueDate: Date | null | undefined,
  referenceDate: Date = new Date()
): boolean {
  if (!dueDate) {
    return false;
  }

  if (status !== InvoiceStatus.SENT && status !== InvoiceStatus.OVERDUE) {
    return false;
  }

  return dueDate.getTime() < getStartOfUtcDay(referenceDate).getTime();
}

export function resolveInvoiceStatus(
  status: InvoiceStatus,
  dueDate: Date | null | undefined,
  referenceDate: Date = new Date()
): InvoiceStatus {
  if (status === InvoiceStatus.PAID || status === InvoiceStatus.DRAFT) {
    return status;
  }

  if (isInvoiceOverdue(status, dueDate, referenceDate)) {
    return InvoiceStatus.OVERDUE;
  }

  if (status === InvoiceStatus.OVERDUE) {
    return InvoiceStatus.SENT;
  }

  return status;
}

/**
 * Transitions all past-due SENT invoices for a user to OVERDUE in PostgreSQL.
 */
export async function syncOverdueInvoices(
  userId: string,
  referenceDate: Date = new Date()
): Promise<number> {
  const cutoff = getStartOfUtcDay(referenceDate);
  const result = await prisma.invoice.updateMany({
    where: {
      userId,
      status: InvoiceStatus.SENT,
      dueDate: { lt: cutoff },
    },
    data: {
      status: InvoiceStatus.OVERDUE,
    },
  });

  return result.count;
}
