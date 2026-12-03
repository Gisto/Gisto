import { Link, useRouter } from 'dirty-react-router';
import { BadgeHelp, SlidersHorizontal, LogOut, LayoutDashboard, Plus } from 'lucide-react';
import { ReactNode } from 'react';

import { version } from '../../../../../package.json';

import { NavigationItem } from '@/components/layout/navigation/main/navigation-item.tsx';
import { PageHeader } from '@/components/layout/pages/page-header.tsx';
import { ThemeSwitcher } from '@/components/theme/theme-switcher.tsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip.tsx';
import { getProviderConfig, SnippetProviderType } from '@/constants/providers.tsx';
import { useIsOnline } from '@/hooks/use-is-online.tsx';
import { t } from '@/lib/i18n';
import { useStoreValue, globalState } from '@/lib/store/globalState.ts';
import { cn } from '@/utils';

const SectionLabel = ({ children, isCollapsed }: { children: ReactNode; isCollapsed: boolean }) =>
  isCollapsed ? null : (
    <div className="px-2 pb-1 pt-3 text-[10px] font-medium uppercase tracking-[0.14em] text-muted-foreground/55 first:pt-1">
      {children}
    </div>
  );

const OnlineDot = ({ online, absolute }: { online: boolean; absolute?: boolean }) => (
  <>
    <Tooltip>
      <TooltipTrigger asChild>
        <span
          className={cn(
            'size-2 shrink-0 rounded-full ring-2 ring-sidebar',
            absolute ? 'absolute -right-1 -top-1' : 'ml-2 inline-block',
            online ? 'bg-success' : 'bg-danger'
          )}
        />
      </TooltipTrigger>
      <TooltipContent side="right">{t(online ? 'menu.onLine' : 'menu.offLine')}</TooltipContent>
    </Tooltip>
    <span className="sr-only">{t(online ? 'menu.onLine' : 'menu.offLine')}</span>
  </>
);

export const Navigation = ({ isCollapsed }: { isCollapsed: boolean }) => {
  const online = useIsOnline();
  const user = useStoreValue('user');
  const settings = useStoreValue('settings');
  const { navigate } = useRouter();
  const userRecord = (user ?? {}) as Record<string, unknown>;
  const displayName =
    (typeof userRecord.name === 'string' && userRecord.name) ||
    (typeof userRecord.login === 'string' && userRecord.login) ||
    (typeof userRecord.username === 'string' && userRecord.username) ||
    '';
  const handle =
    (typeof userRecord.login === 'string' && userRecord.login) ||
    (typeof userRecord.username === 'string' && userRecord.username) ||
    '';
  const avatarUrl = typeof userRecord.avatar_url === 'string' ? userRecord.avatar_url : '';
  const initialsSource = displayName || handle;
  const initials = initialsSource
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
  const ProviderIcon = getProviderConfig(
    settings.activeSnippetProvider as SnippetProviderType
  ).Icon;

  return (
    <div data-testid="main-navigation" className="flex h-full flex-col">
      <PageHeader classNames="border-sidebar-border/70 bg-transparent px-3 backdrop-blur-none">
        {isCollapsed ? (
          <h1 className="whitespace-nowrap text-[1rem] font-bold text-primary transition-colors hover:text-primary/80">
            <Link to="/" className="relative inline-flex">
              {'{ G }'}
              <OnlineDot online={online} absolute />
            </Link>
          </h1>
        ) : (
          <div className="flex w-full items-center justify-between">
            <h2 className="font-heading text-xl font-bold text-primary transition-colors hover:text-primary/80">
              <Link to="/" className="relative inline-flex">
                <span className="text-primary">{'{ Gisto }'}</span>
              </Link>{' '}
              <small className="font-numbers text-xs font-light text-muted-foreground">
                v{version}
              </small>
              <OnlineDot online={online} />
            </h2>
          </div>
        )}
      </PageHeader>

      <div className="flex-1 overflow-y-auto p-2">
        <SectionLabel isCollapsed={isCollapsed}>{t('menu.overview')}</SectionLabel>
        <NavigationItem
          isCollapsed={isCollapsed}
          label={t('menu.dashboard')}
          path="/"
          Icon={LayoutDashboard}
        />
        <NavigationItem
          isCollapsed={isCollapsed}
          label={t('menu.newSnippet')}
          path="/new-snippet"
          Icon={Plus}
        />

        <SectionLabel isCollapsed={isCollapsed}>{t('menu.system')}</SectionLabel>
        <NavigationItem
          isCollapsed={isCollapsed}
          label={t('menu.about')}
          path="/about"
          Icon={BadgeHelp}
        />
        <NavigationItem
          isCollapsed={isCollapsed}
          label={t('menu.settings')}
          path="/settings"
          Icon={SlidersHorizontal}
        />
      </div>

      <div className="border-t border-sidebar-border/70 p-2">
        <NavigationItem
          isCollapsed={isCollapsed}
          label={t('menu.logOut')}
          onClick={async () => {
            const confirmation = await confirm(t('common.confirmLogout'));

            if (confirmation) {
              localStorage.removeItem('GITHUB_TOKEN');
              localStorage.removeItem('GITLAB_TOKEN');
              localStorage.removeItem('SNIPPET_BIN_TOKEN');
              localStorage.removeItem('ACTIVE_PROVIDER');
              globalState.setState({
                user: null,
                isLoggedIn: false,
                settings: {
                  ...globalState.getState().settings,
                  activeSnippetProvider: 'github',
                },
              });

              navigate('/');
              window.location.reload();
            }
          }}
          Icon={LogOut}
        />

        <div
          className={cn(
            'mt-1 flex gap-2',
            isCollapsed ? 'flex-col items-center' : 'items-center px-2'
          )}
        >
          {displayName && (
            <div className="flex min-w-0 flex-1 items-center gap-2" title={displayName}>
              <div className="size-6 shrink-0 overflow-hidden rounded-full bg-muted text-muted-foreground ring-1 ring-border/60">
                {avatarUrl ? (
                  <img src={avatarUrl} alt={displayName} className="size-full object-cover" />
                ) : (
                  <div className="flex size-full items-center justify-center text-[9px] font-semibold">
                    {initials || '?'}
                  </div>
                )}
              </div>
              {!isCollapsed && (
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-foreground">{displayName}</div>
                  {handle && (
                    <div className="flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                      <span className="inline-flex size-3 shrink-0 items-center">
                        <ProviderIcon />
                      </span>
                      <span className="truncate">@{handle}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <div className={cn(!isCollapsed && 'ml-auto')}>
            <ThemeSwitcher triggerMode="icon" buttonClassName="size-7 text-muted-foreground" />
          </div>
        </div>
      </div>
    </div>
  );
};
