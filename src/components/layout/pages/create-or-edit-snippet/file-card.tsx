import Editor, { OnMount } from '@monaco-editor/react';
import { Trash } from 'lucide-react';
import { useRef, useState } from 'react';
import { z } from 'zod';

import { ExpandedEditor } from './expanded-editor.tsx';
import { LanguageSelect } from './language-select.tsx';
import { MarkdownHelp } from './markdown-help.tsx';
import { ActionType } from './reducer';

import { Button } from '@/components/ui/button.tsx';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card.tsx';
import { Input } from '@/components/ui/input.tsx';
import { ZodError } from '@/components/zod-error.tsx';
import { EDITOR_OPTIONS } from '@/constants';
import { languageMap } from '@/constants/language-map.ts';
import { t } from '@/lib/i18n';
import { useStoreValue } from '@/lib/store/globalState.ts';
import { cn, getEditorTheme } from '@/utils';
import { defineEditorThemes } from '@/utils/monacoTheme';

type FileCardProps = {
  file: {
    language: string | undefined;
    filename: string | number | readonly string[] | undefined;
    content: string | undefined;
  };
  index: number;
  dispatch: React.Dispatch<ActionType>;
  isEdit: boolean;
  errors: z.ZodIssue[];
  totalFiles: number;
};

export const FileCard = ({ file, index, dispatch, isEdit, errors, totalFiles }: FileCardProps) => {
  const settings = useStoreValue('settings');
  const [content, setContent] = useState(file.content || '');
  const [modalOpen, setModalOpen] = useState(false);
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);

  const fileLanguage = file.language || settings.newSnippetDefaultLanguage;
  const isMarkdownFile =
    fileLanguage.toLowerCase() === 'markdown' ||
    String(file.filename).toLowerCase().endsWith('.md');

  const handleContentChange = (value: string | undefined) => {
    const newValue = value || '';
    setContent(newValue);
    dispatch({ type: 'SET_CONTENT', payload: newValue, index });
  };

  const handleEditorMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;
    const lang = languageMap[fileLanguage] ?? 'text';
    monaco.editor.setModelLanguage(editor.getModel()!, lang);
  };

  return (
    <Card key={`${index}-${file.language}`} className="mb-3">
      <CardHeader className="flex flex-row items-center justify-between space-y-0 px-3 py-2">
        <CardTitle className="flex w-full items-center justify-between text-[13px] font-medium">
          <div className={cn('flex items-center gap-2', file.content === null && 'text-danger')}>
            {file.content === null && <Trash />} {file.filename || t('pages.new.newFile')}{' '}
            {file.content === null && <small>({t('pages.new.willBeDeletedUponUpdate')})</small>}
          </div>
          {totalFiles > 1 && file.content !== null && (
            <Button
              size="xs"
              variant="ghost"
              className="text-muted-foreground hover:text-danger"
              onClick={() => {
                if (isEdit) {
                  dispatch({ type: 'SET_CONTENT', payload: null, index });
                } else {
                  dispatch({ type: 'REMOVE_FILE', index });
                }
              }}
            >
              <Trash className="size-4" /> {t('pages.new.removeFile')}
            </Button>
          )}
        </CardTitle>
      </CardHeader>
      {file.content !== null && (
        <CardContent className="p-3 pt-1">
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-8">
              <label htmlFor="file" className="flex w-1/2 gap-2 text-xs font-medium text-muted-foreground">
                {t('common.file')} <ZodError errors={errors} path={`files.${index}.filename`} />
              </label>
              <label
                htmlFor="file-language"
                className="flex w-1/2 gap-2 text-xs font-medium text-muted-foreground"
              >
                {t('pages.new.fileSyntax')} ({t('common.optional').toLowerCase()})
              </label>
            </div>
            <div className="flex items-center gap-6">
              <Input
                type="text"
                id="file"
                value={file.filename}
                onChange={(e) => dispatch({ type: 'SET_FILENAME', payload: e.target.value, index })}
                placeholder={t('pages.new.enterFileName')}
              />
              <LanguageSelect index={index} fileLanguage={file.language} dispatch={dispatch} />
            </div>

            <div className="flex items-center justify-between">
              <label
                htmlFor="file-content"
                className="flex items-center gap-2 text-xs font-medium text-muted-foreground"
              >
                {t('pages.new.fileContent')}{' '}
                <ZodError errors={errors} path={`files.${index}.content`} />
                {isMarkdownFile && <MarkdownHelp />}
              </label>
              <ExpandedEditor
                content={content}
                onChange={handleContentChange}
                filename={String(file.filename)}
                language={fileLanguage}
                index={index}
                onOpenChange={setModalOpen}
              />
            </div>
            {!modalOpen && (
              <Editor
                key={`${index}-${fileLanguage}`}
                value={content}
                onChange={handleContentChange}
                onMount={handleEditorMount}
                beforeMount={(monaco) => defineEditorThemes(monaco)}
                className="overflow-hidden rounded-md border border-border/70"
                options={{
                  ...EDITOR_OPTIONS,
                  ...settings.editor,
                  readOnly: false,
                  codeLens: false,
                }}
                height={isMarkdownFile ? '60vh' : '30vh'}
                theme={getEditorTheme()}
                language={languageMap[fileLanguage] ?? 'text'}
                path={`file-${index}`}
              />
            )}
          </div>
        </CardContent>
      )}
    </Card>
  );
};
