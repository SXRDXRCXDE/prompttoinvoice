import { InvoiceStatus, Prisma } from '@prisma/client';
import prisma from '../lib/prisma';
import { syncOverdueInvoices } from '../utils/invoiceCalculations';

export interface DashboardStatusBreakdownItem {
  status: InvoiceStatus;
  count: number;
  totalAmount: string;
}

export interface DashboardRecentInvoice {
  id: string;
  invoiceNumber: string;
  title: string;
  status: InvoiceStatus;
  total: string;
  currency: string;
  issueDate: Date;
  dueDate: Date | null;
  createdAt: Date;
  client: {
    id: string;
    name: string;
    email: string | null;
  };
}

export interface DashboardSummary {
  currency: string;
  totalRevenue: string;
  pendingRevenue: string;
  overdueRevenue: string;
  totalInvoices: number;
  paidInvoices: number;
  sentInvoices: number;
  draftInvoices: number;
  pendingInvoices: number;
  overdueInvoices: number;
  totalClients: number;
  statusBreakdown: DashboardStatusBreakdownItem[];
  recentInvoices: DashboardRecentInvoice[];
}

const STATUS_ORDER: readonly InvoiceStatus[] = [
  InvoiceStatus.PAID,
  InvoiceStatus.SENT,
  InvoiceStatus.DRAFT,
  InvoiceStatus.OVERDUE,
];

export async function getDashboardStats(userId: string): Promise<DashboardSummary> {
  await syncOverdueInvoices(userId);

  const [groupedByStatus, totalClients, businessProfile, recentInvoiceRows] =
    await Promise.all([
      prisma.invoice.groupBy({
        by: ['status'],
        where: { userId },
        _count: { _all: true },
        _sum: { total: true },
      }),
      prisma.client.count({ where: { userId } }),
      prisma.businessProfile.findUnique({
        where: { userId },
        select: { currency: true },
      }),
      prisma.invoice.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        select: {
          id: true,
          invoiceNumber: true,
          title: true,
          status: true,
          total: true,
          currency: true,
          issueDate: true,
          dueDate: true,
          createdAt: true,
          client: {
            select: {
              id: true,
              name: true,
              email: true,
            },
          },
        },
      }),
    ]);

  const statusMap = new Map<
    InvoiceStatus,
    { count: number; totalAmount: Prisma.Decimal }
  >();

  for (const status of STATUS_ORDER) {
    statusMap.set(status, {
      count: 0,
      totalAmount: new Prisma.Decimal('0.00'),
    });
  }

  for (const row of groupedByStatus) {
    statusMap.set(row.status, {
      count: row._count._all,
      totalAmount: row._sum.total ?? new Prisma.Decimal('0.00'),
    });
  }

  const paid = statusMap.get(InvoiceStatus.PAID)!;
  const sent = statusMap.get(InvoiceStatus.SENT)!;
  const draft = statusMap.get(InvoiceStatus.DRAFT)!;
  const overdue = statusMap.get(InvoiceStatus.OVERDUE)!;

  const totalRevenue = paid.totalAmount;
  const pendingRevenue = sent.totalAmount.add(draft.totalAmount);
  const overdueRevenue = overdue.totalAmount;

  const paidInvoices = paid.count;
  const sentInvoices = sent.count;
  const draftInvoices = draft.count;
  const pendingInvoices = sentInvoices + draftInvoices;
  const overdueInvoices = overdue.count;
  const totalInvoices = paidInvoices + pendingInvoices + overdueInvoices;

  const statusBreakdown: DashboardStatusBreakdownItem[] = STATUS_ORDER.map((status) => {
    const entry = statusMap.get(status)!;
    return {
      status,
      count: entry.count,
      totalAmount: entry.totalAmount.toFixed(2),
    };
  });

  const recentInvoices: DashboardRecentInvoice[] = recentInvoiceRows.map((inv) => ({
    ...inv,
    total: inv.total.toFixed(2),
  }));

  return {
    currency: businessProfile?.currency ?? 'USD',
    totalRevenue: totalRevenue.toFixed(2),
    pendingRevenue: pendingRevenue.toFixed(2),
    overdueRevenue: overdueRevenue.toFixed(2),
    totalInvoices,
    paidInvoices,
    sentInvoices,
    draftInvoices,
    pendingInvoices,
    overdueInvoices,
    totalClients,
    statusBreakdown,
    recentInvoices,
  };
}
