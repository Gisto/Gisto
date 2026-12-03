import { ReactNode } from 'react';

import { ScrollArea } from '@/components/ui/scroll-area.tsx';

export const PageContent = ({ children }: { children: ReactNode }) => (
  <ScrollArea data-testid="page-content" className="h-[calc(100dvh-48px)] bg-background">
    <div className="mx-auto w-full max-w-[1400px] px-6 py-5">{children}</div>
  </ScrollArea>
);
