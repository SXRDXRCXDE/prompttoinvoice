import { forwardRef, useId, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  hint?: string;
  options: SelectOption[];
  placeholder?: string;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, error, hint, options, placeholder, className, id, ...props },
  ref
) {
  const generatedId = useId();
  const selectId = id ?? generatedId;

  return (
    <div className="w-full min-w-0 space-y-1.5">
      {label && (
        <label
          htmlFor={selectId}
          className="block text-xs font-medium text-ink-secondary"
        >
          {label}
        </label>
      )}
      <div className="relative min-w-0">
        <select
          ref={ref}
          id={selectId}
          className={cn(
            'w-full min-w-0 max-w-full truncate h-10 appearance-none rounded-lg border bg-surface-page pl-3 pr-9 text-sm text-ink-primary transition-colors',
            'focus:outline-none focus:ring-2 focus:ring-brand/15 focus:border-brand',
            'disabled:bg-surface-subtle disabled:text-ink-muted disabled:cursor-not-allowed',
            error
              ? 'border-status-overdue focus:border-status-overdue focus:ring-status-overdue/15'
              : 'border-border-default hover:border-border-strong',
            className
          )}
          {...props}
        >
          {placeholder && (
            <option value="" disabled={props.required}>
              {placeholder}
            </option>
          )}
          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
      </div>
      {error ? (
        <p className="text-xs text-status-overdue">{error}</p>
      ) : (
        hint && <p className="text-xs text-ink-muted">{hint}</p>
      )}
    </div>
  );
});
