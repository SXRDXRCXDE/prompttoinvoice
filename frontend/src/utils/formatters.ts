import type { BadgeVariant } from '@/components/ui';
import type { InvoiceStatus } from '@/types';

export function formatCurrency(amount: string | number, currency = 'USD'): string {
  const numeric = typeof amount === 'number' ? amount : Number(amount);
  const safeValue = Number.isFinite(numeric) ? numeric : 0;

  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency || 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeValue);
  } catch {
    return `${currency || 'USD'} ${safeValue.toFixed(2)}`;
  }
}

export function formatDate(isoDate: string | null | undefined): string {
  if (!isoDate) {
    return '—';
  }
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export interface InvoiceStatusMeta {
  variant: BadgeVariant;
  label: string;
  barColorClass: string;
}

const statusMetaMap: Record<InvoiceStatus, InvoiceStatusMeta> = {
  PAID: {
    variant: 'paid',
    label: 'Paid',
    barColorClass: 'bg-status-paid',
  },
  SENT: {
    variant: 'sent',
    label: 'Sent',
    barColorClass: 'bg-brand',
  },
  DRAFT: {
    variant: 'draft',
    label: 'Draft',
    barColorClass: 'bg-status-draft',
  },
  OVERDUE: {
    variant: 'overdue',
    label: 'Overdue',
    barColorClass: 'bg-status-overdue',
  },
};

export function getInvoiceStatusMeta(status: InvoiceStatus): InvoiceStatusMeta {
  return statusMetaMap[status];
}
