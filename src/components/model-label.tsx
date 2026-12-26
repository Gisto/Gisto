import { Badge } from '@/components/ui/badge';
import { cn } from '@/utils';

const FREE_SUFFIX = ' (Free)';

export function ModelLabel({ label, className }: { label: string; className?: string }) {
  const isFree = label.endsWith(FREE_SUFFIX);
  const name = isFree ? label.slice(0, -FREE_SUFFIX.length) : label;

  return (
    <>
      <span className={cn('min-w-0 flex-1 truncate', className)}>{name}</span>
      {isFree && <Badge className="shrink-0">Free</Badge>}
    </>
  );
}
