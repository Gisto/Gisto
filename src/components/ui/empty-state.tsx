import { cn } from '@/utils';
interface EmptyStateProps {
  className?: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}

export const EmptyState = ({ className, title, description, action }: EmptyStateProps) => {
  return (
    <div
      className={cn(
        'flex min-h-full flex-col items-center justify-center px-6 py-12 text-center',
        className
      )}
    >
      <div className="flex max-w-xs flex-col items-center gap-2.5">
        <div className="mb-1 flex size-9 items-center justify-center rounded-lg border border-border/70 bg-card text-[13px] font-semibold text-muted-foreground">
          {'G'}
        </div>
        <h3 className="text-sm font-medium text-foreground">{title}</h3>
        {description && (
          <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>
        )}
        {action && <div className="mt-2">{action}</div>}
      </div>
    </div>
  );
};
