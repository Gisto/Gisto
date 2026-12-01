import { FileCode2 } from 'lucide-react';

import { AllLanguages } from '@/components/all-languages.tsx';
import { AllTags } from '@/components/all-tags.tsx';
import { CardsCharts } from '@/components/layout/pages/dashboard/cards-charts.tsx';
import { FilesPerSnippet } from '@/components/layout/pages/dashboard/files-per-snippet.tsx';
import { Insights } from '@/components/layout/pages/dashboard/insights.tsx';
import { SnippetsOverTimeChart } from '@/components/layout/pages/dashboard/snippets-over-time-chart.tsx';
import { TopLanguages } from '@/components/layout/pages/dashboard/top-languages.tsx';
import { PageContent } from '@/components/layout/pages/page-content.tsx';
import { PageHeader } from '@/components/layout/pages/page-header.tsx';
import { Updater } from '@/components/updater.tsx';
import { t } from '@/lib/i18n';
import { globalState, useStoreValue } from '@/lib/store/globalState.ts';

const greetingKey = (hour: number): string => {
  if (hour < 12) return 'pages.dashboard.goodMorning';
  if (hour < 18) return 'pages.dashboard.goodAfternoon';

  return 'pages.dashboard.goodEvening';
};

export const DashBoard = () => {
  const search = useStoreValue('search');
  const list = useStoreValue('snippets');
  const isLoading = useStoreValue('isLoading');
  const totalSnippetCount = useStoreValue('totalSnippetCount');
  const user = useStoreValue('user');
  const userRecord = (user ?? {}) as Record<string, unknown>;
  const displayName =
    (typeof userRecord.name === 'string' && userRecord.name) ||
    (typeof userRecord.login === 'string' && userRecord.login) ||
    (typeof userRecord.username === 'string' && userRecord.username) ||
    '';

  const greeting = `${t(greetingKey(new Date().getHours()))}${
    displayName ? `, ${displayName}` : ''
  }`;

  const hasNoData = !list || (list.length === 0 && totalSnippetCount === 0);

  if (hasNoData && !isLoading) {
    return (
      <div data-testid="dashboard" className="flex h-full min-w-0 flex-1 flex-col">
        <PageHeader>
          <span className="text-[13px] font-medium">{t('pages.dashboard.title')}</span>
        </PageHeader>
        <div className="flex flex-1 items-center justify-center">
          <div className="flex flex-col items-center gap-3 text-center">
            <div className="flex size-11 items-center justify-center rounded-xl border border-border/70 bg-card">
              <FileCode2 size={20} strokeWidth={1.5} className="text-muted-foreground" />
            </div>
            <p className="text-[13px] text-muted-foreground">{t('list.noSnippets')}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div data-testid="dashboard" className="flex h-full min-w-0 flex-1 flex-col">
      <PageHeader>
        <div className="flex w-full items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="truncate text-[13px] font-medium text-foreground">{greeting}</div>
            <div className="truncate text-[11px] text-muted-foreground">
              {t('pages.dashboard.subtitle')}
            </div>
          </div>
          <Updater />
        </div>
      </PageHeader>

      <PageContent>
        <CardsCharts />
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <SnippetsOverTimeChart />
          </div>
          <Insights />
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-2">
          <TopLanguages />
          <FilesPerSnippet />
        </div>
        <AllLanguages
          className="mt-8"
          active={search}
          onClick={(language) =>
            search === 'lang:' + language.toLowerCase()
              ? globalState.setState({ search: '' })
              : globalState.setState({ search: `lang:${language.toLowerCase()}` })
          }
        />
        <AllTags
          className="mt-8"
          active={search}
          onClick={(tag) =>
            search === 'tag:' + tag.replace('#', '')
              ? globalState.setState({ search: '' })
              : globalState.setState({ search: `tag:${tag.replace('#', '')}` })
          }
        />
      </PageContent>
    </div>
  );
};
