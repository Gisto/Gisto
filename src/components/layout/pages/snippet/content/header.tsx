import { ChevronsDownUp, ChevronsUpDown, Eye, Code2, FileCode, MoreVertical } from 'lucide-react';

import { downloadFile } from '@/components/download-file.ts';
import { Badge } from '@/components/ui/badge.tsx';
import { Button } from '@/components/ui/button.tsx';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu.tsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip.tsx';
import { t } from '@/lib/i18n';
import { SnippetFileType, SnippetSingleType } from '@/types/snippet.ts';
import { copyToClipboard, getLanguageName, previewAvailable, upperCaseFirst } from '@/utils';

export const Header = ({
  file,
  snippet,
  collapsed,
  setCollapsed,
  preview,
  setPreview,
}: {
  file: SnippetFileType;
  snippet: SnippetSingleType;
  collapsed: boolean;
  setCollapsed: (c: boolean) => void;
  preview: boolean;
  setPreview: (p: boolean) => void;
}) => {
  return (
    <div
      data-testid="snippet-header"
      className="flex items-center justify-between gap-2 border-b border-border/50 bg-background px-3 py-1.5"
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon-sm"
              className="text-muted-foreground hover:text-foreground"
            >
              <MoreVertical className="h-4 w-4" />
              <span className="sr-only">{t('common.more')}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start">
            <DropdownMenuItem asChild>
              <a
                className="cursor-pointer"
                href={`${snippet.html_url}#file-${file.filename
                  .replace(/\\|-|\./g, '-')
                  .replace(/--/g, '-')
                  .toLowerCase()}`}
                target="_blank"
              >
                {upperCaseFirst(t('pages.snippet.openOnWeb'))}
              </a>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => copyToClipboard(file.content)}>
              {t('pages.snippet.copyContentToClipboard')}
            </DropdownMenuItem>

            <DropdownMenuItem>
              <a
                className="cursor-pointer"
                onClick={() => downloadFile(file.content ?? '', file.filename)}
                aria-label={t('pages.snippet.downloadFile')}
              >
                {t('pages.snippet.downloadFile')}
              </a>
            </DropdownMenuItem>

            <DropdownMenuItem asChild>
              <a
                className="cursor-pointer"
                href={`https://carbon.now.sh/${snippet.id}?filename=${file.filename}`}
                target="_blank"
              >
                {t('pages.snippet.openIn')} carbon.now.sh
              </a>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <FileCode className="size-3.5 text-muted-foreground" />

        <Tooltip delayDuration={300}>
          <TooltipTrigger asChild>
            <span className="min-w-0 flex-1 truncate font-numbers text-xs font-medium text-foreground">
              {file.filename}
            </span>
          </TooltipTrigger>
          <TooltipContent>{file.filename}</TooltipContent>
        </Tooltip>
      </div>

      <div className="flex items-center gap-2">
        <Badge variant="secondary" className="text-[10px]">
          {getLanguageName(file) ?? t('common.text')}
        </Badge>
        {previewAvailable(file) && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-muted-foreground hover:text-foreground"
            onClick={() => setPreview(!preview)}
          >
            {preview ? <Code2 className="size-4" /> : <Eye className="size-4" />}
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon-sm"
          className="text-muted-foreground hover:text-foreground"
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? (
            <ChevronsUpDown className="size-4" />
          ) : (
            <ChevronsDownUp className="size-4" />
          )}
        </Button>
      </div>
    </div>
  );
};
