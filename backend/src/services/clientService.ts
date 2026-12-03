import prisma from '../lib/prisma';
import { ConflictError, NotFoundError } from '../utils/apiError';
import type {
  CreateClientInput,
  ListClientsQuery,
  UpdateClientInput,
} from '../validators/clientValidator';

export async function listClients(userId: string, query: ListClientsQuery) {
  return prisma.client.findMany({
    where: {
      userId,
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: 'insensitive' } },
              { email: { contains: query.search, mode: 'insensitive' } },
            ],
          }
        : {}),
    },
    include: {
      _count: {
        select: { invoices: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getClientById(userId: string, clientId: string) {
  const client = await prisma.client.findFirst({
    where: { id: clientId, userId },
    include: {
      invoices: {
        orderBy: { issueDate: 'desc' },
        select: {
          id: true,
          invoiceNumber: true,
          title: true,
          status: true,
          subtotal: true,
          tax: true,
          total: true,
          currency: true,
          issueDate: true,
          dueDate: true,
          createdAt: true,
        },
      },
    },
  });

  if (!client) {
    throw new NotFoundError('Client not found');
  }

  return client;
}

export async function createClient(userId: string, input: CreateClientInput) {
  return prisma.client.create({
    data: {
      userId,
      name: input.name,
      email: input.email,
      phone: input.phone,
      address: input.address,
      country: input.country,
      notes: input.notes,
    },
  });
}

export async function updateClient(
  userId: string,
  clientId: string,
  input: UpdateClientInput
) {
  const existing = await prisma.client.findFirst({
    where: { id: clientId, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new NotFoundError('Client not found');
  }

  return prisma.client.update({
    where: { id: existing.id },
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      address: input.address,
      country: input.country,
      notes: input.notes,
    },
  });
}

export async function deleteClient(userId: string, clientId: string): Promise<void> {
  const existing = await prisma.client.findFirst({
    where: { id: clientId, userId },
    select: {
      id: true,
      _count: {
        select: { invoices: true },
      },
    },
  });

  if (!existing) {
    throw new NotFoundError('Client not found');
  }

  if (existing._count.invoices > 0) {
    throw new ConflictError(
      'Cannot delete client with existing invoices. Invoice history must be preserved.',
      { invoiceCount: existing._count.invoices }
    );
  }

  await prisma.client.delete({
    where: { id: existing.id },
  });
}
