import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-[4px] border px-2 py-0.5 text-xs font-semibold transition-colors',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)]',
        secondary:
          'border-[var(--color-border-subtle)] bg-[var(--color-surface-muted)] text-[var(--color-text-secondary)]',
        outline:
          'border-[var(--color-border-control)] bg-transparent text-[var(--color-text-primary)]',
        pro: 'rounded-full border-transparent bg-[var(--color-plan-pro-accent)] text-[var(--color-text-inverse)]',
        gold: 'border-transparent bg-[var(--color-badge-gold)] text-[var(--color-text-inverse)]',
        promo:
          'rounded-full border-transparent bg-[var(--color-promo-bg)] text-[var(--color-promo-text)]',
        success:
          'border-transparent bg-[var(--color-feedback-correct)] text-[var(--color-text-inverse)]',
        destructive:
          'border-transparent bg-[var(--color-feedback-wrong)] text-[var(--color-text-inverse)]',
      },
    },
    defaultVariants: {
      variant: 'secondary',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
