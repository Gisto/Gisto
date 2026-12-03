'use client';

import * as TabsPrimitive from '@radix-ui/react-tabs';
import * as React from 'react';
import { cloneElement, isValidElement } from 'react';

import { useIsMobile } from '@/hooks/use-mobile';
import { cn } from '@/utils';

interface ChildProps {
  variant?: 'line' | 'pill';
}

const Tabs = TabsPrimitive.Root;
const TabsList = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.List>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> & ChildProps
>(({ className, ...props }, ref) => {
  const isMobile = useIsMobile();

  const childrenWithEnhancedProps = React.Children.map(props.children, (child) => {
    if (isValidElement(child)) {
      const childProps = child.props as ChildProps;
      return cloneElement(child as React.ReactElement<ChildProps>, {
        ...childProps,
        variant: props.variant,
      });
    }

    return child;
  });

  return (
    <TabsPrimitive.List
      ref={ref}
      className={cn(
        'inline-flex h-8 items-center justify-center rounded-lg border border-border/60 bg-muted/60 p-0.5 text-muted-foreground',
        props?.variant === 'line' &&
          'inline-flex h-auto w-full items-center! justify-start! gap-0 rounded-none border-0 border-b border-border/70 bg-transparent p-0! text-muted-foreground',
        props?.variant !== 'line' &&
          isMobile &&
          'flex h-auto flex-wrap items-center justify-start gap-1',
        className
      )}
      {...props}
    >
      {childrenWithEnhancedProps}
    </TabsPrimitive.List>
  );
});
TabsList.displayName = TabsPrimitive.List.displayName;

const TabsTrigger = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & {
    variant?: 'line' | 'pill';
  }
>(({ className, ...props }, ref) => {
  return (
    <TabsPrimitive.Trigger
      ref={ref}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium ring-offset-background transition-[background-color,color,box-shadow] focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50',
        props?.variant !== 'line' &&
          'data-[state=active]:border-primary data-[state=active]:text-primary data-[state=active]:ring-1 data-[state=active]:ring-primary',
        props?.variant === 'line' &&
          'mx-0 -mb-px inline-flex items-center justify-start whitespace-nowrap rounded-none border-b-2 border-transparent px-2.5 py-2 text-[13px] font-medium shadow-none transition-colors first-of-type:ml-0 disabled:pointer-events-none disabled:text-muted-foreground data-[state=active]:border-foreground data-[state=active]:bg-transparent data-[state=active]:font-medium data-[state=active]:text-foreground data-[state=active]:shadow-none',
        className
      )}
      {...props}
    />
  );
});
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent = React.forwardRef<
  React.ElementRef<typeof TabsPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
>(({ className, ...props }, ref) => (
  <TabsPrimitive.Content
    ref={ref}
    className={cn(
      'mt-3 ring-offset-background focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2',
      className
    )}
    {...props}
  />
));
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent };
