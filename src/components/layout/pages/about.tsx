import { check } from '@tauri-apps/plugin-updater';
import {
  SidebarClose,
  SidebarOpen,
  Github,
  GitCommit,
  Heart,
  Globe,
  BookOpen,
  Bug,
  Twitter,
  Scale,
  Copy,
  RefreshCw,
} from 'lucide-react';
import { useState } from 'react';

import { version } from '../../../../package.json';

import { isTauri } from '@/components/isTauri.ts';
import { PageContent } from '@/components/layout/pages/page-content.tsx';
import { PageHeader } from '@/components/layout/pages/page-header.tsx';
import { toast } from '@/components/toast';
import { Button } from '@/components/ui/button.tsx';
import { Updater } from '@/components/updater.tsx';
import { getProviderConfig, getTranslation, SnippetProviderType } from '@/constants/providers.tsx';
import { t } from '@/lib/i18n';
import { useStoreValue } from '@/lib/store/globalState.ts';
import { cn } from '@/utils';

type Props = {
  isCollapsed?: boolean;
  setIsCollapsed?: (b: boolean) => void;
  params?: Record<string, string>;
};

const LinkButton = ({
  href,
  icon: Icon,
  label,
}: {
  href: string;
  icon: React.ElementType;
  label: string;
}) => (
  <Button asChild variant="outline">
    <a href={href} target="_blank" rel="noopener noreferrer">
      <Icon className="size-4" />
      {label}
    </a>
  </Button>
);

const copyText = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const el = document.createElement('textarea');
    el.value = text;
    el.style.position = 'fixed';
    el.style.opacity = '0';
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand('copy');
    el.remove();
    return ok;
  }
};

export const About = ({ isCollapsed = false, setIsCollapsed = () => {} }: Props = {}) => {
  const settings = useStoreValue('settings');
  const [checking, setChecking] = useState(false);

  if (window.location.search.includes('__crash_test__'))
    throw new Error('boundary verification crash');

  const desktop = isTauri();
  const os =
    (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ||
    navigator.platform ||
    '';
  const platform = [t(desktop ? 'pages.about.platformDesktop' : 'pages.about.platformWeb'), os]
    .filter(Boolean)
    .join(' · ');
  const provider = getTranslation(
    getProviderConfig(settings.activeSnippetProvider as SnippetProviderType).label
  );
  const builtDate = new Date(__BUILD_DATE__).toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const diagnostics = [
    `Gisto v${version} (${__COMMIT_HASH__})`,
    `Platform: ${platform}`,
    `Provider: ${provider}`,
    `Built: ${builtDate}`,
    `User agent: ${navigator.userAgent}`,
  ].join('\n');

  const handleCopyDiagnostics = async () => {
    const ok = await copyText(diagnostics);

    toast.info({ message: t(ok ? 'pages.about.diagnosticsCopied' : 'api.errorTryToRefresh') });
  };

  const handleCheckUpdates = async () => {
    setChecking(true);

    try {
      const update = await check();

      toast.info({
        message: update?.version
          ? t('components.updateAvailable', { version: update.version })
          : t('pages.about.upToDate'),
      });
    } catch {
      toast.error({ message: t('api.errorTryToRefresh') });
    } finally {
      setChecking(false);
    }
  };

  return (
    <div data-testid="about" className="flex h-full min-w-0 flex-1 flex-col">
      <PageHeader>
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground hover:text-foreground"
          onClick={() => setIsCollapsed(!isCollapsed)}
        >
          {!isCollapsed ? <SidebarClose className="size-4" /> : <SidebarOpen className="size-4" />}
        </Button>
        <div className="truncate text-[13px] font-medium text-foreground">
          {t('pages.about.title')}
        </div>
      </PageHeader>

      <PageContent>
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          <div className="flex items-center gap-4">
            <img
              src="/icon-192.png"
              className="size-14 shrink-0 rounded-xl shadow-sm ring-1 ring-border/60"
              alt={t('pages.about.title')}
            />
            <div className="min-w-0">
              <h1 className="text-lg font-semibold tracking-tight text-foreground">
                {t('pages.about.title')}
              </h1>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                <span className="font-numbers">v{version}</span>
                <span aria-hidden>·</span>
                <span className="flex items-center gap-1 font-mono">
                  <GitCommit className="size-3" />
                  {__COMMIT_HASH__}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-3 text-[13px] leading-relaxed text-muted-foreground">
            <p>{t('pages.about.aboutParagraph')}</p>
            <p>{t('pages.about.privacyParagraph')}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <LinkButton
              href="https://github.com/Gisto/Gisto"
              icon={Github}
              label={t('pages.about.github')}
            />
            <LinkButton href="https://gisto.org" icon={Globe} label={t('pages.about.website')} />
            <LinkButton
              href="https://twitter.com/gistoapp"
              icon={Twitter}
              label={t('pages.about.twitter')}
            />
            <LinkButton
              href="https://github.com/Gisto/Gisto/blob/main/CHANGELOG.md"
              icon={BookOpen}
              label={t('pages.about.changelog')}
            />
            <LinkButton
              href="https://github.com/Gisto/Gisto/issues"
              icon={Bug}
              label={t('pages.about.issues')}
            />
          </div>

          <div className="rounded-lg border border-border/60 bg-card/40 p-4">
            <div className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
              <span>{t('pages.about.platformLabel')}</span>
              <span className="text-foreground/80">{platform}</span>
              <span>{t('pages.about.providerLabel')}</span>
              <span className="text-foreground/80">{provider}</span>
              <span>{t('pages.about.builtLabel')}</span>
              <span className="text-foreground/80">{builtDate}</span>
            </div>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Button variant="outline" size="sm" onClick={handleCopyDiagnostics}>
                <Copy className="size-4" />
                {t('pages.about.copyDiagnostics')}
              </Button>
              {desktop && (
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleCheckUpdates}
                  disabled={checking}
                >
                  <RefreshCw className={cn('size-4', checking && 'animate-spin')} />
                  {t('pages.about.checkForUpdates')}
                </Button>
              )}
              <Updater />
            </div>
          </div>

          <a
            href="https://github.com/sponsors/Gisto"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-lg border border-danger/30 py-2.5 text-[13px] font-medium text-danger transition-colors hover:bg-danger/10"
          >
            <Heart className="size-4" />
            {t('pages.about.sponsor')}
          </a>

          <div className="space-y-2 border-t border-border/60 pt-4 text-center">
            <p className="text-[11px] leading-relaxed text-muted-foreground/70">
              {t('pages.about.acknowledgements')}
            </p>
            <p className="flex items-center justify-center gap-2 text-[11px] text-muted-foreground">
              <Scale className="size-3" />
              {t('pages.about.mitLicense', { year: new Date().getFullYear() })}
            </p>
          </div>
        </div>
      </PageContent>
    </div>
  );
};
