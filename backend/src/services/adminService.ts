import { InvoiceStatus, Prisma } from '@prisma/client';
import prisma from '../lib/prisma';
import { BadRequestError, NotFoundError } from '../utils/apiError';
import type { ListAdminUsersQuery } from '../validators/adminValidator';

const safeAdminUserSelect = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: {
      invoices: true,
      clients: true,
    },
  },
} as const;

export async function getAdminDashboard() {
  const [
    totalUsers,
    activeUsers,
    blockedUsers,
    totalInvoices,
    totalClients,
    recentRegistrations,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { isActive: false } }),
    prisma.invoice.count(),
    prisma.client.count(),
    prisma.user.findMany({
      orderBy: { createdAt: 'desc' },
      take: 5,
      select: safeAdminUserSelect,
    }),
  ]);

  return {
    totalUsers,
    activeUsers,
    blockedUsers,
    totalInvoices,
    totalClients,
    recentRegistrations,
  };
}

export async function listUsers(query: ListAdminUsersQuery) {
  const where: Prisma.UserWhereInput = {
    ...(query.status === 'active'
      ? { isActive: true }
      : query.status === 'blocked'
        ? { isActive: false }
        : {}),
    ...(query.search
      ? {
          OR: [
            { name: { contains: query.search, mode: 'insensitive' } },
            { email: { contains: query.search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  return prisma.user.findMany({
    where,
    select: safeAdminUserSelect,
    orderBy: { createdAt: 'desc' },
  });
}

export async function getUserById(userId: string) {
  const [user, groupedInvoices] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...safeAdminUserSelect,
        businessProfile: true,
      },
    }),
    prisma.invoice.groupBy({
      by: ['status'],
      where: { userId },
      _count: { _all: true },
      _sum: { total: true },
    }),
  ]);

  if (!user) {
    throw new NotFoundError('User not found');
  }

  let paidInvoices = 0;
  let pendingInvoices = 0;
  let overdueInvoices = 0;
  let totalRevenue = new Prisma.Decimal('0.00');

  for (const row of groupedInvoices) {
    if (row.status === InvoiceStatus.PAID) {
      paidInvoices += row._count._all;
      totalRevenue = totalRevenue.add(row._sum.total ?? new Prisma.Decimal('0.00'));
    } else if (row.status === InvoiceStatus.OVERDUE) {
      overdueInvoices += row._count._all;
    } else {
      pendingInvoices += row._count._all;
    }
  }

  const totalInvoices = paidInvoices + pendingInvoices + overdueInvoices;

  return {
    ...user,
    stats: {
      totalInvoices,
      paidInvoices,
      pendingInvoices,
      overdueInvoices,
      totalRevenue: totalRevenue.toFixed(2),
      totalClients: user._count.clients,
    },
  };
}

export async function updateUserStatus(
  adminId: string,
  targetUserId: string,
  isActive: boolean
) {
  if (adminId === targetUserId && !isActive) {
    throw new BadRequestError('Administrators cannot block their own account');
  }

  const existing = await prisma.user.findUnique({
    where: { id: targetUserId },
    select: { id: true },
  });

  if (!existing) {
    throw new NotFoundError('User not found');
  }

  return prisma.user.update({
    where: { id: targetUserId },
    data: { isActive },
    select: safeAdminUserSelect,
  });
}
