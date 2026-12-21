import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded border px-1.5 py-0.5 text-[10px] font-medium leading-3.5 tracking-[0.01em] transition-colors whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-border bg-muted text-muted-foreground',
        outline: 'border-border bg-background text-foreground',
        amber: 'border-border bg-muted text-foreground',
        brand: 'border-border bg-secondary text-foreground',
        draft: 'border-border bg-status-draft-bg text-status-draft-text',
        review: 'border-[#D5E0EC] bg-status-review-bg text-status-review-text',
        approved: 'border-[#DCD9EA] bg-status-approved-bg text-status-approved-text',
        published: 'border-[#BBF7D0] bg-status-published-bg text-status-published-text',
        suspended: 'border-[#FECACA] bg-status-suspended-bg text-status-suspended-text',
        warning: 'border-[#FDE68A] bg-status-warning-bg text-status-warning-text',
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
