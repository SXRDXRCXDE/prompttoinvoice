import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, leftIcon, className, id, ...props },
  ref
) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={inputId}
          className="block text-xs font-medium text-ink-secondary"
        >
          {label}
        </label>
      )}
      <div className="relative">
        {leftIcon && (
          <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-muted">
            {leftIcon}
          </span>
        )}
        <input
          ref={ref}
          id={inputId}
          className={cn(
            'w-full h-10 rounded-lg border bg-surface-page px-3 text-sm text-ink-primary placeholder:text-ink-muted transition-colors',
            'focus:outline-none focus:ring-2 focus:ring-brand/15 focus:border-brand',
            'disabled:bg-surface-subtle disabled:text-ink-muted disabled:cursor-not-allowed',
            error
              ? 'border-status-overdue focus:border-status-overdue focus:ring-status-overdue/15'
              : 'border-border-default hover:border-border-strong',
            leftIcon ? 'pl-9' : '',
            className
          )}
          {...props}
        />
      </div>
      {error ? (
        <p className="text-xs text-status-overdue">{error}</p>
      ) : (
        hint && <p className="text-xs text-ink-muted">{hint}</p>
      )}
    </div>
  );
});
