import { useRouter } from 'dirty-react-router';
import {
  FileCode,
  RefreshCcw,
  SidebarClose,
  SidebarOpen,
  Plus,
  Loader,
  List,
  Tag,
  ChevronsUpDown,
  ChevronsUp,
} from 'lucide-react';
import { useCallback, useMemo, useState } from 'react';

import { FilterDropdown } from '@/components/layout/navigation/snippets-list/filter-dropdown.tsx';
import { ListItem } from '@/components/layout/navigation/snippets-list/item.tsx';
import { SearchInput } from '@/components/layout/navigation/snippets-list/search-input.tsx';
import { TreeView } from '@/components/layout/navigation/snippets-list/tree-view.tsx';
import { PageHeader } from '@/components/layout/pages/page-header.tsx';
import { Loading } from '@/components/loading.tsx';
import { SimpleTooltip } from '@/components/simple-tooltip.tsx';
import { Button } from '@/components/ui/button.tsx';
import { EmptyState } from '@/components/ui/empty-state.tsx';
import { ScrollArea } from '@/components/ui/scroll-area.tsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip.tsx';
import useIntersectionObserver from '@/hooks/use-intersection-observer.tsx';
import { useSnippets } from '@/hooks/use-snippets.tsx';
import { t } from '@/lib/i18n';
import { globalState, useStoreValue } from '@/lib/store/globalState.ts';
import { SnippetEnrichedType } from '@/types/snippet.ts';
import { cn, searchFilter } from '@/utils';
const ListStatus = ({
  filteredCount,
  totalCount,
  totalSnippetCount,
  isLoading,
}: {
  filteredCount: number;
  totalCount: number;
  totalSnippetCount: number;
  isLoading: boolean;
}) => {
  if (totalCount > 0) {
    return (
      <>
        <FileCode className="size-3" />{' '}
        {t('list.filteredSnippets', {
          filtered: filteredCount,
          number: totalSnippetCount || totalCount,
        })}
        {isLoading && <Loader size={16} className="animate-spin" />}
      </>
    );
  }

  if (isLoading) {
    return (
      <>
        <Loading size={3} className="flex items-center justify-center mr-1" />{' '}
        {t('list.refreshingData')}
      </>
    );
  }

  return null;
};

const SnippetListContent = ({
  snippets,
  isLoading,
  onCreate,
}: {
  snippets: SnippetEnrichedType[];
  isLoading: boolean;
  onCreate: () => void;
}) => {
  if (snippets.length === 0 && isLoading) {
    return <ListSkeleton />;
  }

  if (snippets.length === 0) {
    return (
      <EmptyState
        className="min-h-full"
        title={t('list.noSnippets')}
        description={t('list.noSnippetsDescription')}
        action={
          <Button className="cursor-pointer" variant="outline" size="xs" onClick={onCreate}>
            <Plus className="size-4" />
            {t('common.create')} {t('common.snippet')}
          </Button>
        }
      />
    );
  }

  return (
    <>
      {snippets.map((snippet) => (
        <LazyListItem key={snippet.id} snippet={snippet} />
      ))}
    </>
  );
};

const LazyListItem = ({ snippet }: { snippet: SnippetEnrichedType }) => {
  const [isInView, ref] = useIntersectionObserver<HTMLDivElement>();

  return (
    <div ref={ref}>{isInView ? <ListItem snippet={snippet} /> : <div className="h-[68px]" />}</div>
  );
};

const ListSkeleton = () =>
  [...Array.from({ length: 10 })].map((_, index) => {
    return (
      <div key={`item-${index}`} className="border-b border-border/50 px-3 py-3">
        <div className="h-3 w-2/3 animate-pulse rounded bg-accent" />
        <div className="mt-2 h-2.5 w-1/2 animate-pulse rounded bg-accent/70" />
      </div>
    );
  });

const RefreshButton = ({
  isLoading,
  isRefreshing,
  onClick,
}: {
  isLoading: boolean;
  isRefreshing: boolean;
  onClick: () => void;
}) => {
  if (isRefreshing) {
    return <Loader size={16} className="animate-spin" />;
  }

  if (!isLoading) {
    return (
      <Tooltip>
        <TooltipTrigger>
          <RefreshCcw className="size-3 cursor-pointer" onClick={onClick} />
        </TooltipTrigger>
        <TooltipContent>{t('list.refreshTheList')}</TooltipContent>
      </Tooltip>
    );
  }

  return null;
};

const SnippetsListFooter = ({
  isLoading,
  isRefreshing,
  refresh,
  filteredCount,
  totalCount,
  totalSnippetCount,
  apiRateLimits,
}: {
  isLoading: boolean;
  isRefreshing: boolean;
  refresh: () => void;
  filteredCount: number;
  totalCount: number;
  totalSnippetCount: number;
  apiRateLimits?: { remaining: number; limit: number; reset: string } | null;
}) => {
  return (
    <div className="flex h-9 shrink-0 items-center justify-between gap-2 border-t border-border/60 px-2.5 text-[11px] text-muted-foreground">
      <div className="flex items-center gap-2">
        <ListStatus
          filteredCount={filteredCount}
          totalCount={totalCount}
          totalSnippetCount={totalSnippetCount}
          isLoading={isLoading}
        />

        <RefreshButton isLoading={isLoading} isRefreshing={isRefreshing} onClick={refresh} />
      </div>
      <div>
        {apiRateLimits && (
          <Tooltip>
            <TooltipTrigger>
              {t('list.apiRate')}:{' '}
              <span className="font-numbers">
                {apiRateLimits.remaining}/{apiRateLimits.limit}
              </span>
            </TooltipTrigger>
            <TooltipContent>
              {t('list.apiRateLimit')}, {apiRateLimits.limit}/{t('common.hour')}{' '}
              {t('list.nextReset')}: {apiRateLimits.reset}
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </div>
  );
};

export const Lists = ({
  setIsCollapsed,
  isCollapsed,
}: {
  setIsCollapsed: (b: boolean) => void;
  isCollapsed: boolean;
}) => {
  const { navigate } = useRouter();
  const { isLoading, isRefreshing, refresh } = useSnippets();
  const allSnippets = useStoreValue('snippets');
  const search = useStoreValue('search');
  const apiRateLimits = useStoreValue('apiRateLimits');
  const totalSnippetCount = useStoreValue('totalSnippetCount');
  const settings = useStoreValue('settings');
  const sidebarViewMode = settings?.sidebarViewMode || 'list';
  const [allExpanded, setAllExpanded] = useState(false);

  const handleCollapse = useCallback(() => {
    setIsCollapsed(!isCollapsed);
  }, [isCollapsed, setIsCollapsed]);

  const handleViewModeChange = useCallback(
    (mode: 'list' | 'tags' | 'languages') => {
      globalState.setState({
        settings: { ...settings, sidebarViewMode: mode },
      });
    },
    [settings]
  );

  // Memoize filtered results using only the debounced global search
  const listOfSnippets = useMemo(() => {
    return searchFilter(search, allSnippets);
  }, [search, allSnippets]);

  if (!listOfSnippets) {
    return null;
  }

  return (
    <div data-testid="snippets-list" className="flex flex-col h-full">
      <PageHeader classNames="gap-1.5 px-2">
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={handleCollapse}
          className="shrink-0 text-muted-foreground hover:text-foreground"
          aria-label={isCollapsed ? t('common.expandAll') : t('common.collapseAll')}
        >
          {!isCollapsed ? <SidebarClose className="size-4" /> : <SidebarOpen className="size-4" />}
        </Button>
        <div className="min-w-0 flex-1">
          <SearchInput allSnippets={allSnippets} />
        </div>
        <FilterDropdown />
      </PageHeader>
      <div className="flex items-center justify-between gap-2 border-b border-border/60 px-2 py-1.5">
        <div className="flex items-center gap-0.5 rounded-md bg-muted/50 p-0.5">
          <Button
            variant="ghost"
            size="xs"
            onClick={() => handleViewModeChange('list')}
            className={cn(
              'h-6 gap-1 rounded-sm px-1.5 text-[11px]',
              sidebarViewMode === 'list'
                ? 'bg-background text-foreground shadow-xs hover:bg-background'
                : 'text-muted-foreground'
            )}
          >
            <List className="size-3" />
            {t('common.list')}
          </Button>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => handleViewModeChange('tags')}
            className={cn(
              'h-6 gap-1 rounded-sm px-1.5 text-[11px]',
              sidebarViewMode === 'tags'
                ? 'bg-background text-foreground shadow-xs hover:bg-background'
                : 'text-muted-foreground'
            )}
          >
            <Tag className="size-3" />
            {t('common.tags')}
          </Button>
          <Button
            variant="ghost"
            size="xs"
            onClick={() => handleViewModeChange('languages')}
            className={cn(
              'h-6 gap-1 rounded-sm px-1.5 text-[11px]',
              sidebarViewMode === 'languages'
                ? 'bg-background text-foreground shadow-xs hover:bg-background'
                : 'text-muted-foreground'
            )}
          >
            <FileCode className="size-3" />
            {t('common.languages')}
          </Button>
        </div>
        {sidebarViewMode !== 'list' && (
          <SimpleTooltip content={allExpanded ? t('common.collapseAll') : t('common.expandAll')}>
            <Button
              variant="ghost"
              size="xs"
              className="h-6 px-1.5 text-xs"
              onClick={() => setAllExpanded((prev) => !prev)}
            >
              {allExpanded ? (
                <ChevronsUp className="size-3" />
              ) : (
                <ChevronsUpDown className="size-3" />
              )}
            </Button>
          </SimpleTooltip>
        )}
      </div>
      {sidebarViewMode === 'list' ? (
        <ScrollArea className="flex-1">
          <SnippetListContent
            snippets={listOfSnippets}
            isLoading={isLoading}
            onCreate={() => navigate('/new-snippet')}
          />
        </ScrollArea>
      ) : (
        <TreeView
          key={`${sidebarViewMode}-${allExpanded}`}
          mode={sidebarViewMode === 'tags' ? 'tags' : 'languages'}
          allExpanded={allExpanded}
        />
      )}
      <SnippetsListFooter
        isLoading={isLoading}
        isRefreshing={isRefreshing}
        refresh={refresh}
        filteredCount={listOfSnippets.length}
        totalCount={allSnippets.length}
        totalSnippetCount={totalSnippetCount}
        apiRateLimits={apiRateLimits}
      />
    </div>
  );
};
