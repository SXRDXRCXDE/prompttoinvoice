import { FileText } from 'lucide-react';
import { cn } from '@/utils/cn';

export interface BrandLogoProps {
  className?: string;
  compact?: boolean;
}

export function BrandLogo({ className, compact = false }: BrandLogoProps) {
  return (
    <div className={cn('inline-flex items-center gap-2.5', className)}>
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-white shadow-card">
        <FileText className="h-4 w-4" />
      </div>
      {!compact && (
        <span className="text-base font-semibold tracking-tight text-ink-primary">
          PromptToInvoice
        </span>
      )}
    </div>
  );
}
