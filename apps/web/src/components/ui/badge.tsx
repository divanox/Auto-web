import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4 transition-colors whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-light-primary text-light-on-primary',
        secondary: 'border-border bg-secondary text-secondary-foreground',
        outline: 'border-border bg-background text-foreground',
        amber: 'border-amber-200 bg-admin-accent-soft text-on-admin-accent-soft',
        brand: 'border-blue-200 bg-client-brand-soft text-client-brand-foreground',
        draft: 'border-slate-200 bg-status-draft-bg text-status-draft-text',
        review: 'border-blue-200 bg-status-review-bg text-status-review-text',
        approved: 'border-violet-200 bg-status-approved-bg text-status-approved-text',
        published: 'border-emerald-200 bg-status-published-bg text-status-published-text',
        suspended: 'border-red-200 bg-status-suspended-bg text-status-suspended-text',
        warning: 'border-amber-200 bg-status-warning-bg text-status-warning-text',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
