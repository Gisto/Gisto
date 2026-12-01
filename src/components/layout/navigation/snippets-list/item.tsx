import { useRouter } from 'dirty-react-router';
import {
  ShieldCheck,
  Shield,
  Star,
  Calendar,
  File,
  MessageSquareText,
  Pencil,
  Trash,
  MonitorUp,
} from 'lucide-react';

import type { MouseEvent, ReactNode } from 'react';

import { KindIcon } from '@/components/snippet-kinds/kind-icon.tsx';
import { toast } from '@/components/toast';
import { Badge } from '@/components/ui/badge.tsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip.tsx';
import { t } from '@/lib/i18n';
import { snippetService } from '@/lib/providers/snippet-service.ts';
import { globalState, useStoreValue } from '@/lib/store/globalState.ts';
import { SnippetEnrichedType } from '@/types/snippet.ts';
import { cn, fetchAndUpdateSnippets, getTags, removeTags, upperCaseFirst } from '@/utils';

const ActionButton = ({
  children,
  label,
  onClick,
  className,
}: {
  children: ReactNode;
  label: string;
  onClick: (event: MouseEvent) => void | Promise<void>;
  className?: string;
}) => (
  <Tooltip delayDuration={100}>
    <TooltipTrigger asChild>
      <button
        type="button"
        aria-label={label}
        onClick={onClick}
        className={cn(
          'inline-flex size-5 items-center justify-center rounded-sm text-muted-foreground/70 transition-colors hover:bg-accent hover:text-foreground',
          className
        )}
      >
        {children}
      </button>
    </TooltipTrigger>
    <TooltipContent>{label}</TooltipContent>
  </Tooltip>
);

export const ListItem = ({ snippet }: { snippet: SnippetEnrichedType }) => {
  const search = useStoreValue('search');
  const openInEditor = useStoreValue('openInEditor');
  const { navigate, path } = useRouter();

  const active = path === `/snippets/${snippet.id}`;

  const badges = getTags(snippet.description);
  const title = removeTags(snippet.description) || t('common.untitled');
  const fileCount = Object.keys(snippet.files).length;
  const commentCount = snippet.comments.edges.length;

  return (
    <div
      className={cn(
        'group relative cursor-pointer border-b border-border/50 px-3 py-2.5 transition-colors',
        active ? 'bg-accent/60' : 'hover:bg-accent/30'
      )}
      onClick={() => navigate(`/snippets/${snippet.id}`)}
    >
      {active && <span className="absolute left-0 top-0 h-full w-0.5 bg-primary" aria-hidden />}

      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <Tooltip delayDuration={300}>
              <TooltipTrigger asChild>
                <h4 className="truncate text-[13px] font-medium leading-5 text-foreground">
                  {title}
                </h4>
              </TooltipTrigger>
              <TooltipContent>{title}</TooltipContent>
            </Tooltip>
            {snippet.kind !== 'snippet' && (
              <Tooltip delayDuration={100}>
                <TooltipTrigger asChild>
                  <span className="inline-flex shrink-0">
                    <KindIcon kind={snippet.kind} className="size-3.5 text-primary" />
                  </span>
                </TooltipTrigger>
                <TooltipContent>{upperCaseFirst(t(`common.${snippet.kind}`))}</TooltipContent>
              </Tooltip>
            )}
            {openInEditor[snippet.id] && (
              <Tooltip delayDuration={100}>
                <TooltipTrigger asChild>
                  <span className="inline-flex shrink-0">
                    <MonitorUp
                      className="size-3.5 text-primary"
                      aria-label={t('pages.snippet.openInEditor')}
                    />
                  </span>
                </TooltipTrigger>
                <TooltipContent>{t('pages.snippet.openInEditor')}</TooltipContent>
              </Tooltip>
            )}
          </div>

          <div className="mt-1 flex items-center gap-2 text-[11px] text-muted-foreground/80">
            <span className="inline-flex items-center gap-1">
              <Calendar className="size-3" />
              <span className="font-numbers">{new Date(snippet.createdAt).toDateString()}</span>
            </span>
            <span className="text-border">·</span>
            <Tooltip delayDuration={100}>
              <TooltipTrigger asChild>
                <span className="inline-flex items-center gap-1">
                  <File strokeWidth={1.5} className="size-3" />
                  <span className="font-numbers">{fileCount}</span>
                </span>
              </TooltipTrigger>
              <TooltipContent>
                {t('list.snippetHas')} {fileCount}{' '}
                {fileCount === 1 ? t('common.file') : t('common.files')}
              </TooltipContent>
            </Tooltip>
            {commentCount > 0 && (
              <>
                <span className="text-border">·</span>
                <Tooltip delayDuration={100}>
                  <TooltipTrigger asChild>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquareText className="size-3" />
                      <span className="font-numbers">{commentCount}</span>
                    </span>
                  </TooltipTrigger>
                  <TooltipContent>
                    {t('list.snippetHas')} {commentCount}{' '}
                    {commentCount === 1 ? t('common.comment') : t('common.comments')}
                  </TooltipContent>
                </Tooltip>
              </>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-0.5 opacity-70 transition-opacity group-hover:opacity-100">
          {snippet.isPublic ? (
            <ActionButton
              label={`${upperCaseFirst(t('common.public'))} ${t('common.snippet')}`}
              onClick={async (event) => {
                event.preventDefault();
                event.stopPropagation();
                const confirmation = await confirm(
                  t('list.sureToChangeVisibility', {
                    name: removeTags(snippet.description).trim(),
                    visibility: t('common.private'),
                  })
                );
                if (confirmation) {
                  await snippetService.toggleSnippetVisibility(snippet.id);
                  await fetchAndUpdateSnippets();
                }
              }}
            >
              <Shield strokeWidth={1.5} className="size-3.5 text-danger" />
            </ActionButton>
          ) : (
            <ActionButton
              label={`${upperCaseFirst(t('common.private'))} ${t('common.snippet')}`}
              onClick={async (event) => {
                event.preventDefault();
                event.stopPropagation();
                const confirmation = await confirm(
                  t('list.sureToChangeVisibility', {
                    name: removeTags(snippet.description).trim(),
                    visibility: t('common.public'),
                  })
                );

                if (confirmation) {
                  await snippetService.toggleSnippetVisibility(snippet.id);
                  await fetchAndUpdateSnippets();
                }
              }}
            >
              <ShieldCheck strokeWidth={1.5} className="size-3.5 text-success" />
            </ActionButton>
          )}

          {snippetService.capabilities.supportsStars &&
            (snippet.starred ? (
              <ActionButton
                label={`${upperCaseFirst(t('common.starred'))} ${t('common.snippet')}`}
                onClick={async (event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  await snippetService.deleteStar(snippet.id);
                }}
              >
                <Star strokeWidth={1.5} className="size-3.5 fill-primary text-primary" />
              </ActionButton>
            ) : (
              <ActionButton
                label={`${upperCaseFirst(t('common.star'))} ${t('common.snippet')}`}
                onClick={async (event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  await snippetService.addStar(snippet.id);
                }}
              >
                <Star strokeWidth={1.5} className="size-3.5" />
              </ActionButton>
            ))}

          <ActionButton
            label={`${upperCaseFirst(t('common.edit'))} ${t('common.snippet')}`}
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              navigate(`/edit/${snippet.id}`);
            }}
          >
            <Pencil strokeWidth={1.5} className="size-3.5" />
          </ActionButton>

          <ActionButton
            label={`${upperCaseFirst(t('common.delete'))} ${t('common.snippet')}`}
            onClick={async (event) => {
              event.preventDefault();
              event.stopPropagation();
              const confirmation = await confirm(
                t('list.sureToDelete', {
                  description: removeTags(snippet.description).trim(),
                })
              );

              if (confirmation) {
                const value = await snippetService.deleteSnippet(snippet.id, false);

                if (value.success) {
                  toast.info({ message: t('list.snippetDeleted') });
                }
              }
            }}
            className="hover:text-danger"
          >
            <Trash strokeWidth={1.5} className="size-3.5" />
          </ActionButton>
        </div>
      </div>

      {(snippet.languages.length > 0 || badges.length > 0) && (
        <div className="mt-1.5 flex flex-wrap items-center gap-1">
          {snippet.languages.slice(0, 3).map((language) => {
            const filter = `lang:${language.name.toLowerCase()}`;

            return (
              <Badge
                key={language.name}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  globalState.setState({
                    search: filter === search ? '' : filter,
                  });
                }}
                variant={search === filter ? 'default' : 'primary-outline'}
                className="h-5 cursor-pointer gap-1 whitespace-nowrap px-1.5 text-[10px]"
              >
                <span
                  className="size-1.5 rounded-full border border-border/50"
                  style={{ background: language.color }}
                />
                {language.name}
              </Badge>
            );
          })}

          {badges.slice(0, 3).map((tag) => {
            const filter = `tag:${tag.replace('#', '')}`;

            return (
              <Badge
                key={tag}
                onClick={(event) => {
                  event.preventDefault();
                  event.stopPropagation();
                  globalState.setState({
                    search: filter === search ? '' : filter,
                  });
                }}
                variant={search === filter ? 'default' : 'secondary'}
                className="h-5 cursor-pointer whitespace-nowrap px-1.5 text-[10px]"
              >
                {tag}
              </Badge>
            );
          })}
          {snippet.languages.length + badges.length > 6 && (
            <span className="text-[10px] text-muted-foreground/60">
              +{snippet.languages.length + badges.length - 6}
            </span>
          )}
        </div>
      )}
    </div>
  );
};
