import { InvoiceStatus, Prisma } from '@prisma/client';
import prisma from '../lib/prisma';
import { NotFoundError } from '../utils/apiError';
import {
  calculateInvoiceTotals,
  resolveInvoiceStatus,
  syncOverdueInvoices,
} from '../utils/invoiceCalculations';
import {
  assertUniqueInvoiceNumber,
  generateNextInvoiceNumber,
} from '../utils/invoiceNumber';
import type {
  CreateInvoiceInput,
  ListInvoicesQuery,
  UpdateInvoiceInput,
} from '../validators/invoiceValidator';

async function assertClientBelongsToUser(userId: string, clientId: string): Promise<void> {
  const client = await prisma.client.findFirst({
    where: { id: clientId, userId },
    select: { id: true },
  });

  if (!client) {
    throw new NotFoundError('Client not found');
  }
}

export async function listInvoices(userId: string, query: ListInvoicesQuery) {
  await syncOverdueInvoices(userId);

  const where: Prisma.InvoiceWhereInput = {
    userId,
    ...(query.status ? { status: query.status } : {}),
    ...(query.clientId ? { clientId: query.clientId } : {}),
    ...(query.search
      ? {
          OR: [
            { invoiceNumber: { contains: query.search, mode: 'insensitive' } },
            { title: { contains: query.search, mode: 'insensitive' } },
            { client: { name: { contains: query.search, mode: 'insensitive' } } },
            { client: { email: { contains: query.search, mode: 'insensitive' } } },
          ],
        }
      : {}),
  };

  return prisma.invoice.findMany({
    where,
    include: {
      client: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
      _count: {
        select: { items: true },
      },
    },
    orderBy: {
      [query.sortBy]: query.sortOrder,
    },
  });
}

export async function getInvoiceById(userId: string, invoiceId: string) {
  await syncOverdueInvoices(userId);

  const invoice = await prisma.invoice.findFirst({
    where: { id: invoiceId, userId },
    include: {
      client: true,
      items: true,
    },
  });

  if (!invoice) {
    throw new NotFoundError('Invoice not found');
  }

  const businessProfile = await prisma.businessProfile.findUnique({
    where: { userId },
  });

  return {
    ...invoice,
    businessProfile,
  };
}

export async function createInvoice(userId: string, input: CreateInvoiceInput) {
  await assertClientBelongsToUser(userId, input.clientId);

  const invoiceNumber = input.invoiceNumber
    ? await assertUniqueInvoiceNumber(userId, input.invoiceNumber)
    : await generateNextInvoiceNumber(userId);

  let currency = input.currency;
  if (!currency) {
    const businessProfile = await prisma.businessProfile.findUnique({
      where: { userId },
      select: { currency: true },
    });
    currency = businessProfile?.currency ?? 'USD';
  }

  const totals = calculateInvoiceTotals({
    items: input.items,
    taxRate: input.taxRate,
    taxAmount: input.tax,
  });

  const dueDate = input.dueDate ?? null;
  const resolvedStatus = resolveInvoiceStatus(
    input.status ?? InvoiceStatus.DRAFT,
    dueDate
  );

  return prisma.invoice.create({
    data: {
      userId,
      clientId: input.clientId,
      invoiceNumber,
      title: input.title,
      description: input.description ?? null,
      status: resolvedStatus,
      subtotal: totals.subtotal,
      taxRate: totals.taxRate,
      tax: totals.tax,
      total: totals.total,
      currency,
      issueDate: input.issueDate ?? new Date(),
      dueDate,
      paymentTerms: input.paymentTerms ?? null,
      notes: input.notes ?? null,
      items: {
        create: totals.items.map((item) => ({
          description: item.description,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          amount: item.amount,
        })),
      },
    },
    include: {
      client: true,
      items: true,
    },
  });
}

export async function updateInvoice(
  userId: string,
  invoiceId: string,
  input: UpdateInvoiceInput
) {
  const existing = await prisma.invoice.findFirst({
    where: { id: invoiceId, userId },
  });

  if (!existing) {
    throw new NotFoundError('Invoice not found');
  }

  await assertClientBelongsToUser(userId, input.clientId);

  const invoiceNumber = input.invoiceNumber
    ? await assertUniqueInvoiceNumber(userId, input.invoiceNumber, existing.id)
    : existing.invoiceNumber;

  const totals = calculateInvoiceTotals({
    items: input.items,
    taxRate: input.taxRate,
    taxAmount: input.tax,
  });

  const resolvedDueDate =
    input.dueDate !== undefined ? input.dueDate : existing.dueDate;
  const resolvedStatus = resolveInvoiceStatus(
    input.status ?? existing.status,
    resolvedDueDate
  );

  const updatedInvoice = await prisma.$transaction(async (tx) => {
    await tx.invoiceItem.deleteMany({
      where: { invoiceId: existing.id },
    });

    return tx.invoice.update({
      where: { id: existing.id },
      data: {
        clientId: input.clientId,
        invoiceNumber,
        title: input.title,
        description:
          input.description !== undefined ? input.description : existing.description,
        status: resolvedStatus,
        subtotal: totals.subtotal,
        taxRate: totals.taxRate,
        tax: totals.tax,
        total: totals.total,
        currency: input.currency ?? existing.currency,
        issueDate: input.issueDate ?? existing.issueDate,
        dueDate: resolvedDueDate,
        paymentTerms:
          input.paymentTerms !== undefined ? input.paymentTerms : existing.paymentTerms,
        notes: input.notes !== undefined ? input.notes : existing.notes,
        items: {
          create: totals.items.map((item) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            amount: item.amount,
          })),
        },
      },
      include: {
        client: true,
        items: true,
      },
    });
  });

  const businessProfile = await prisma.businessProfile.findUnique({
    where: { userId },
  });

  return {
    ...updatedInvoice,
    businessProfile,
  };
}

export async function updateInvoiceStatus(
  userId: string,
  invoiceId: string,
  status: InvoiceStatus
) {
  const existing = await prisma.invoice.findFirst({
    where: { id: invoiceId, userId },
  });

  if (!existing) {
    throw new NotFoundError('Invoice not found');
  }

  const nextStatus =
    status === InvoiceStatus.SENT
      ? resolveInvoiceStatus(status, existing.dueDate)
      : status;

  return prisma.invoice.update({
    where: { id: existing.id },
    data: { status: nextStatus },
    include: {
      client: true,
      items: true,
    },
  });
}

export async function deleteInvoice(userId: string, invoiceId: string): Promise<void> {
  const existing = await prisma.invoice.findFirst({
    where: { id: invoiceId, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new NotFoundError('Invoice not found');
  }

  await prisma.invoice.delete({
    where: { id: existing.id },
  });
}
