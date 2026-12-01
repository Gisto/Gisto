import { Link, useRouter } from 'dirty-react-router';
import { ElementType } from 'react';

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip.tsx';
import { cn } from '@/utils';

const Content = ({
  label,
  isCollapsed,
  Icon,
  active,
}: {
  Icon: ElementType;
  label: string;
  isCollapsed: boolean;
  active: boolean;
}) => (
  <div
    className={cn(
      'flex min-w-0 items-center gap-2',
      isCollapsed && 'justify-center gap-0'
    )}
  >
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex size-4 shrink-0 items-center justify-center">
          <Icon className={cn('size-4', active ? 'text-primary' : 'text-muted-foreground')} />
        </span>
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={10}>
        {label}
      </TooltipContent>
    </Tooltip>

    {isCollapsed ? null : <span className="truncate">{label}</span>}
  </div>
);

export const NavigationItem = ({
  Icon,
  label,
  isCollapsed,
  ...props
}: {
  Icon: ElementType;
  label: string;
  isCollapsed: boolean;
} & ({ onClick: () => void } | { path: string })) => {
  const { path: currentPath } = useRouter();
  const active = 'path' in props && props.path === currentPath;

  const wrapper = cn(
    'relative flex h-8 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
    active && 'bg-accent font-medium text-accent-foreground',
    isCollapsed && 'justify-center px-0'
  );

  const indicator = active ? (
    <span className="absolute -left-2 top-1/2 h-3.5 w-0.5 -translate-y-1/2 rounded-r-full bg-primary" />
  ) : null;

  if ('path' in props) {
    return (
      <Link to={props.path} className={wrapper}>
        {indicator}
        <Content Icon={Icon} label={label} isCollapsed={isCollapsed} active={active} />
      </Link>
    );
  }

  return (
    <div onClick={props.onClick} className={wrapper}>
      {indicator}
      <Content Icon={Icon} label={label} isCollapsed={isCollapsed} active={active} />
    </div>
  );
};
