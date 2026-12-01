import { cva } from 'class-variance-authority';

export const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium leading-none transition-colors focus:outline-hidden focus:ring-2 focus:ring-ring/50',
  {
    variants: {
      variant: {
        default: 'border-primary/20 bg-primary/12 text-primary hover:bg-primary/16',
        secondary: 'border-border/60 bg-secondary text-secondary-foreground hover:bg-accent',
        destructive:
          'border-destructive/20 bg-destructive/12 text-destructive hover:bg-destructive/16',
        outline: 'border-border bg-transparent text-muted-foreground',
        'primary-outline': 'border-primary/20 bg-primary/10 text-primary/90 hover:bg-primary/14',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);
