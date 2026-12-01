import * as React from 'react';

import { cn } from '@/utils';

export const PageHeader = ({
  children,
  classNames,
}: {
  children: React.ReactNode;
  classNames?: string;
}) => (
  <div
    data-testid="page-header"
    className={cn(
      'flex h-12 shrink-0 items-center gap-2 border-b border-border/60 bg-background/80 px-4 backdrop-blur-sm',
      classNames
    )}
  >
    {children}
  </div>
);
