import { Loader2 } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
}

const sizeClasses: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-8 w-8',
};

export function Spinner({ size = 'md', label, className }: SpinnerProps) {
  return (
    <div className={cn('inline-flex items-center gap-2 text-ink-secondary', className)}>
      <Loader2 className={cn('animate-spin text-brand', sizeClasses[size])} />
      {label && <span className="text-sm">{label}</span>}
    </div>
  );
}
