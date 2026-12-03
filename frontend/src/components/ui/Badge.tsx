import type { HTMLAttributes } from 'react';
import { cn } from '@/utils/cn';

export type BadgeVariant =
  | 'paid'
  | 'sent'
  | 'draft'
  | 'overdue'
  | 'neutral'
  | 'brand'
  | 'success'
  | 'warning'
  | 'danger';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  paid: 'bg-status-paid-bg text-status-paid',
  success: 'bg-status-paid-bg text-status-paid',
  sent: 'bg-status-sent-bg text-status-sent',
  brand: 'bg-brand-soft text-brand',
  draft: 'bg-status-draft-bg text-status-draft',
  neutral: 'bg-surface-muted text-ink-secondary',
  overdue: 'bg-status-overdue-bg text-status-overdue',
  danger: 'bg-status-overdue-bg text-status-overdue',
  warning: 'bg-status-warning-bg text-status-warning',
};

export function Badge({
  variant = 'neutral',
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium tracking-tight',
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
