import { Moon, Sun } from 'lucide-react';

import { useTheme } from '@/components/theme/theme-provider.tsx';
import { Button } from '@/components/ui/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu.tsx';
import { t } from '@/lib/i18n';
import { cn } from '@/utils';

type ThemeSwitcherProps = {
  showLabel?: boolean;
  className?: string;
  buttonClassName?: string;
  triggerMode?: 'icon' | 'row';
};

export function ThemeSwitcher({
  showLabel = false,
  className,
  buttonClassName,
  triggerMode = 'icon',
}: ThemeSwitcherProps) {
  const { setTheme, theme, resolvedTheme } = useTheme();
  const label =
    theme === 'system'
      ? `${t('theme.system')} (${t(`theme.${resolvedTheme}`)})`
      : t(`theme.${theme}`);

  if (triggerMode === 'row') {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            className={cn(
              'mb-0.5 flex h-8 w-full items-center gap-2 rounded-md px-2 text-[13px] text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground',
              showLabel ? 'justify-start' : 'justify-center',
              className
            )}
          >
            <span className="relative flex size-4 items-center justify-center">
              <Sun className="size-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
              <Moon className="absolute size-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            </span>
            {showLabel && <span className="truncate">{label}</span>}
            <span className="sr-only">{t('common.toggleTheme')}</span>
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setTheme('light')}>{t('theme.light')}</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setTheme('dark')}>{t('theme.dark')}</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setTheme('system')}>
            {t('theme.system')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  return (
    <div className={cn(showLabel && 'flex items-center gap-2', className)}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className={buttonClassName}>
            <Sun className="size-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
            <Moon className="absolute size-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
            <span className="sr-only">{t('common.toggleTheme')}</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => setTheme('light')}>{t('theme.light')}</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setTheme('dark')}>{t('theme.dark')}</DropdownMenuItem>
          <DropdownMenuItem onClick={() => setTheme('system')}>
            {t('theme.system')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {showLabel && <span className="text-[13px] text-muted-foreground">{label}</span>}
    </div>
  );
}
