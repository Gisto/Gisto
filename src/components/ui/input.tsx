import * as React from 'react';

import { cn } from '@/utils';

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-8 w-full rounded-md border border-input bg-transparent px-2.5 py-1 text-[13px] text-foreground shadow-xs transition-[border-color,box-shadow] placeholder:text-muted-foreground/70',
          'focus-visible:border-ring/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/25',
          'file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground',
          'disabled:cursor-not-allowed disabled:opacity-50',
          'selection:bg-primary/25',
          className
        )}
        ref={ref}
        {...props}
      />
    );
  }
);
Input.displayName = 'Input';

export { Input };
