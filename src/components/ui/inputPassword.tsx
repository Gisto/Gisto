import { Eye, EyeClosed } from 'lucide-react';
import * as React from 'react';
import { useState } from 'react';

import { cn } from '@/utils';

const InputPassword = React.forwardRef<HTMLInputElement, React.ComponentProps<'input'>>(
  ({ className, ...props }, ref) => {
    const [show, setMask] = useState<boolean>(false);

    return (
      <div className={'relative flex items-center'}>
        <input
          type={show ? 'text' : 'password'}
          className={cn(
            'flex h-8 w-full rounded-md border border-input bg-transparent px-2.5 py-1 pr-9 text-[13px] shadow-xs transition-[border-color,box-shadow] placeholder:text-muted-foreground/70',
            'focus-visible:border-ring/60 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/25',
            'disabled:cursor-not-allowed disabled:opacity-50',
            !show && 'tracking-wide',
            className
          )}
          ref={ref}
          {...props}
        />
        <button
          type="button"
          tabIndex={-1}
          aria-label={show ? 'Hide' : 'Show'}
          onClick={() => setMask(!show)}
          className="absolute right-1.5 inline-flex size-6 items-center justify-center rounded-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          {show ? <Eye className="size-3.5" /> : <EyeClosed className="size-3.5" />}
        </button>
      </div>
    );
  }
);
InputPassword.displayName = 'InputPassword';

export { InputPassword };
