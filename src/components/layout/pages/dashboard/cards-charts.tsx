import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card.tsx';
import { t } from '@/lib/i18n';
import { snippetService } from '@/lib/providers/snippet-service.ts';
import { useStoreValue } from '@/lib/store/globalState.ts';
import { upperCaseFirst } from '@/utils';

const CardSkeleton = () => (
  <Card className="flex-1">
    <CardHeader>
      <div className="h-4 w-24 bg-foreground/10 rounded animate-pulse" />
      <div className="h-3 w-full bg-foreground/10 rounded animate-pulse" />
    </CardHeader>
    <CardContent className="flex justify-end">
      <div className="h-8 w-16 bg-foreground/10 rounded animate-pulse" />
    </CardContent>
  </Card>
);

export const CardsCharts = () => {
  const list = useStoreValue('snippets');
  const totalSnippetCount = useStoreValue('totalSnippetCount');

  const isLoading = !list || (list.length === 0 && totalSnippetCount === 0);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
    );
  }

  const cardCharts = [
    {
      title: `${upperCaseFirst(t('common.public'))} / ${upperCaseFirst(t('common.private'))}`,
      value: `${list.filter((snippet) => snippet.isPublic).length}/${list.filter((snippet) => !snippet.isPublic).length}`,
      description: t('pages.dashboard.publicAndPrivateNumbers', { number: list.length }),
      show: true,
    },
    {
      title: upperCaseFirst(t('common.starred')),
      value: list.filter((snippet) => snippet.starred).length,
      description: t('pages.dashboard.starredNumbers', { number: list.length }),
      show: snippetService.capabilities.supportsStars,
    },
    {
      title: upperCaseFirst(t('common.untagged')),
      value: list.filter((snippet) => snippet.tags.length === 0).length,
      description: t('pages.dashboard.snippetsWithNoTags'),
      show: true,
    },
    {
      title: upperCaseFirst(t('common.untitled')),
      value: list.filter(
        (snippet) => snippet.isUntitled || snippet.description.trim().toLowerCase() === 'untitled'
      ).length,
      description: t('pages.dashboard.snippetsWithNoDescription'),
      show: true,
    },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {cardCharts
        .filter((chart) => chart.show)
        .map((chart) => {
          return (
            <Card key={chart.title} className="flex h-full flex-col">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 p-4 pb-0">
                <CardTitle className="line-clamp-2 min-h-6 text-[11px] font-semibold uppercase tracking-[0.12em] text-primary">
                  {chart.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="font-numbers text-3xl font-semibold leading-none text-foreground">
                  {chart.value}
                </div>
                <CardDescription className="mt-2 min-h-8 text-[11px] leading-relaxed">
                  {chart.description}
                </CardDescription>
              </CardContent>
            </Card>
          );
        })}
    </div>
  );
};
