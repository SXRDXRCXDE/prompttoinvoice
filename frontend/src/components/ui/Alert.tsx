import type { ReactNode } from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '@/utils/cn';

export type AlertVariant = 'info' | 'success' | 'warning' | 'error';

export interface AlertProps {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const variantStyles: Record<
  AlertVariant,
  { container: string; icon: ReactNode }
> = {
  info: {
    container: 'border-brand/20 bg-brand-soft text-brand',
    icon: <Info className="h-4 w-4 shrink-0 mt-0.5" />,
  },
  success: {
    container: 'border-status-paid/20 bg-status-paid-bg text-status-paid',
    icon: <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />,
  },
  warning: {
    container: 'border-status-warning/25 bg-status-warning-bg text-status-warning',
    icon: <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />,
  },
  error: {
    container: 'border-status-overdue/20 bg-status-overdue-bg text-status-overdue',
    icon: <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />,
  },
};

export function Alert({
  variant = 'info',
  title,
  children,
  onDismiss,
  className,
}: AlertProps) {
  const styles = variantStyles[variant];

  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm',
        styles.container,
        className
      )}
    >
      {styles.icon}
      <div className="flex-1 min-w-0">
        {title && <p className="font-semibold mb-0.5">{title}</p>}
        <div className="text-xs leading-relaxed opacity-95">{children}</div>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss alert"
          className="rounded-md p-0.5 opacity-70 hover:opacity-100 transition-opacity cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
