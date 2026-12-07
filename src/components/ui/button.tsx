import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[6px] text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-brand-primary)] focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 cursor-pointer',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--color-brand-primary)] text-[var(--color-text-inverse)] hover:bg-[var(--color-brand-primary-hover)]',
        secondary:
          'bg-[var(--color-surface-muted)] text-[var(--color-text-primary)] hover:bg-[var(--color-divider)]',
        outline:
          'border border-[var(--color-border-control)] bg-[var(--color-surface-card)] text-[var(--color-text-primary)] hover:bg-[var(--color-surface-muted)]',
        ghost:
          'text-[var(--color-text-primary)] hover:bg-[var(--color-surface-muted)]',
        destructive:
          'bg-[var(--color-feedback-wrong)] text-[var(--color-text-inverse)] hover:opacity-90',
        link: 'text-[var(--color-brand-link)] underline-offset-4 hover:underline',
        promo:
          'border border-[var(--color-promo-text)] bg-transparent text-[var(--color-promo-text)] hover:bg-[var(--color-promo-bg)]',
        pro: 'bg-[var(--color-plan-pro-accent)] text-[var(--color-text-inverse)] hover:opacity-90',
      },
      size: {
        default: 'h-10 px-4 py-2',
        sm: 'h-8 rounded-[4px] px-3 text-xs',
        lg: 'h-12 px-6 text-base',
        touch: 'min-h-[44px] min-w-[44px] px-4 py-2.5',
        icon: 'h-10 w-10',
        'icon-touch': 'h-11 w-11',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
