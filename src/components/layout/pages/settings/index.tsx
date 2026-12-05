import MonacoEditor from '@monaco-editor/react';
import {
  SidebarClose,
  SidebarOpen,
  Download,
  Upload,
  Sparkles,
  Palette,
  Code2,
  Type,
  Boxes,
  Scale,
} from 'lucide-react';
import { useState, useRef, useCallback } from 'react';

import type { AssistantMessage } from '@/components/prompt-assistant.tsx';
import type { ChatMessage } from '@/lib/api/ai-api.ts';

import { AIChatDialog } from '@/components/ai-chat-dialog.tsx';
import { PageContent } from '@/components/layout/pages/page-content.tsx';
import { PageHeader } from '@/components/layout/pages/page-header.tsx';
import { DynamicSettings } from '@/components/layout/pages/settings/dynamic-settings.tsx';
import { Button } from '@/components/ui/button.tsx';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input.tsx';
import { InputPassword } from '@/components/ui/inputPassword.tsx';
import { Separator } from '@/components/ui/separator.tsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EDITOR_OPTIONS } from '@/constants';
import { GISTO_APP_CONTEXT } from '@/constants/ai-context';
import { getProviderConfig, getTranslation, SnippetProviderType } from '@/constants/providers.tsx';
import { generateAiResponse, AiApiError, isAiAvailable } from '@/lib/api/ai-api.ts';
import { exportLocalDatabase, importLocalDatabase } from '@/lib/api/local-api.ts';
import { t } from '@/lib/i18n';
import { updateSettings, useStoreValue, defaultSettings } from '@/lib/store/globalState.ts';
import { getEditorTheme } from '@/utils';
import { defineEditorThemes } from '@/utils/monacoTheme';

type Props = {
  isCollapsed?: boolean;
  setIsCollapsed?: (b: boolean) => void;
  params?: Record<string, string>;
};

const settingsTabTriggerClass =
  'flex w-auto items-center justify-start gap-2.5 whitespace-nowrap rounded-lg px-3 py-2 text-[13px] font-normal text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring/50 data-[state=active]:bg-primary/10 data-[state=active]:font-medium data-[state=active]:text-primary data-[state=active]:ring-0 lg:w-full';

export const Settings = ({ isCollapsed = false, setIsCollapsed = () => {} }: Props = {}) => {
  const settings = useStoreValue('settings');
  const [chatOpen, setChatOpen] = useState(false);
  const [chatMessages, setChatMessages] = useState<AssistantMessage[]>([]);
  const [chatLoading, setChatLoading] = useState(false);
  const [, setTick] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const forceUpdate = () => setTick((tick) => tick + 1);

  const handleChange = (key: string, value: unknown) =>
    updateSettings({
      [key]: value,
    });

  const handleResetFonts = () =>
    updateSettings({
      bodyFont: defaultSettings.bodyFont,
      headingFont: defaultSettings.headingFont,
      numbersFont: defaultSettings.numbersFont,
      'editor.fontFamily': defaultSettings.editor.fontFamily,
    } as Record<string, unknown>);

  const handleExport = async () => {
    try {
      const blob = await exportLocalDatabase();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `gisto-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export failed:', error);
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      await importLocalDatabase(file);
    } catch (error) {
      console.error('Import failed:', error);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleChatSend = useCallback(
    async (prompt: string) => {
      const userMessage: AssistantMessage = {
        id: crypto.randomUUID(),
        role: 'user',
        content: prompt,
      };
      const updated = [...chatMessages, userMessage];
      setChatMessages(updated);

      if (!isAiAvailable()) {
        setChatMessages([
          ...updated,
          {
            id: crypto.randomUUID(),
            role: 'assistant',
            content: t('api.configureAiProvider'),
          },
        ]);
        return;
      }

      const msgs: ChatMessage[] = updated.map((m) => ({ role: m.role, content: m.content }));

      setChatLoading(true);
      try {
        const result = await generateAiResponse({
          prompt,
          messages: msgs,
          systemContext: GISTO_APP_CONTEXT,
        });
        setChatMessages((prev) => [
          ...prev,
          { id: crypto.randomUUID(), role: 'assistant', content: result },
        ]);
      } catch (error) {
        const msg =
          error instanceof AiApiError
            ? `Error: ${error.message}`
            : `Error: ${error instanceof Error ? error.message : t('api.unexpectedError')}`;
        setChatMessages((prev) => [
          ...prev,
          { id: crypto.randomUUID(), role: 'assistant', content: msg },
        ]);
      } finally {
        setChatLoading(false);
      }
    },
    [chatMessages]
  );

  const {
    editor,
    externalEditor,
    ai,
    theme,
    baseColor,
    headingFont,
    numbersFont,
    bodyFont,
    language,
    activeSnippetProvider,
    newSnippetDefaultLanguage,
    sidebarCollapsedByDefault,
    filesCollapsedByDefault,
    newSnippetPublicByDefault,
    jsonPreviewCollapsedByDefault,
    filesPreviewEnabledByDefault,
    sortFilesByMarkdownFirst,
    specialSnippetKinds,
    dashboardSnippetsOverTimeRange,
    sidebarViewMode,
  } = settings;

  const providerConfig = getProviderConfig(activeSnippetProvider as SnippetProviderType);

  // Group settings into logical sections
  const appearanceSettings = {
    theme,
    baseColor,
    language,
  };

  const dashboardSettings = {
    dashboardSnippetsOverTimeRange,
  };

  const fontSettings = {
    bodyFont,
    headingFont,
    numbersFont,
  };

  const snippetDefaultSettings = {
    newSnippetDefaultLanguage,
    newSnippetPublicByDefault,
    specialSnippetKinds,
  };

  const snippetLayoutSettings = {
    sidebarViewMode,
    sidebarCollapsedByDefault,
    filesCollapsedByDefault,
    filesPreviewEnabledByDefault,
    jsonPreviewCollapsedByDefault,
    sortFilesByMarkdownFirst,
  };

  const editorDisplaySettings = {
    fontLigatures: editor.fontLigatures,
    fontSize: editor.fontSize,
    lineHeight: editor.lineHeight,
    lineNumbers: editor.lineNumbers,
    minimap: editor.minimap,
    renderWhitespace: editor.renderWhitespace,
    renderLineHighlight: editor.renderLineHighlight,
    codeLens: editor.codeLens,
    smoothScrolling: editor.smoothScrolling,
  };

  const editorFormattingSettings = {
    tabSize: editor.tabSize,
    insertSpaces: editor.insertSpaces,
    detectIndentation: editor.detectIndentation,
    wordWrap: editor.wordWrap,
    wordWrapColumn: editor.wordWrapColumn,
    formatOnPaste: editor.formatOnPaste,
    formatOnType: editor.formatOnType,
  };

  return (
    <div data-testid="settings" className="flex h-full min-w-0 flex-1 flex-col">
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
          {t('pages.settings.title')}
        </div>
      </PageHeader>

      <PageContent>
        <Tabs
          orientation="vertical"
          defaultValue="appearance"
          className="flex flex-col gap-6 lg:flex-row lg:gap-6"
        >
          <div className="w-full shrink-0 lg:sticky lg:top-4 lg:w-60 lg:self-start">
            <TabsList className="flex h-auto w-full flex-row items-stretch justify-start gap-1 overflow-x-auto rounded-xl border border-border/60 bg-card/60 p-1.5 text-muted-foreground lg:flex-col lg:overflow-visible">
              <TabsTrigger value="appearance" className={settingsTabTriggerClass}>
                <Palette className="size-4 shrink-0" />
                {t('pages.settings.appearance')}
              </TabsTrigger>
              <TabsTrigger value="snippets" className={settingsTabTriggerClass}>
                <Boxes className="size-4 shrink-0" />
                {t('pages.settings.snippets')}
              </TabsTrigger>
              <TabsTrigger value="editor" className={settingsTabTriggerClass}>
                <Code2 className="size-4 shrink-0" />
                {t('pages.settings.editor')}
              </TabsTrigger>
              <TabsTrigger value="fonts" className={settingsTabTriggerClass}>
                <Type className="size-4 shrink-0" />
                {t('pages.settings.fonts')}
              </TabsTrigger>
              <TabsTrigger value="ai" className={settingsTabTriggerClass}>
                <Sparkles className="size-4 shrink-0" />
                {t('pages.settings.aiAssistant')}
              </TabsTrigger>
            </TabsList>
          </div>

          <div className="min-w-0 flex-1">
            <TabsContent value="appearance" className="mt-0">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>{t('pages.settings.gistoSettings')}</CardTitle>
                    <CardDescription>{t('pages.settings.themeLanguageAndTokens')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <DynamicSettings
                      settings={appearanceSettings as Record<string, unknown>}
                      onChange={handleChange}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>{t('pages.dashboard.title')}</CardTitle>
                    <CardDescription>{t('pages.dashboard.snippetsOverTime')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <DynamicSettings
                      settings={dashboardSettings as Record<string, unknown>}
                      onChange={handleChange}
                    />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="snippets" className="mt-0">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>{t('pages.settings.snippetProvider')}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="rounded-md border border-border/60 bg-muted/40 px-2.5 py-1.5 text-[13px]">
                      {getTranslation(providerConfig.label)}
                    </div>
                    {activeSnippetProvider !== 'local' &&
                      activeSnippetProvider !== 'snippet-bin' && (
                        <div className="flex flex-col gap-1.5">
                          <label className="text-[13px] font-medium text-foreground">
                            {getTranslation(providerConfig.tokenLabel)}
                          </label>
                          <InputPassword
                            value={localStorage.getItem(providerConfig.tokenKey) || ''}
                            onChange={(e) => {
                              localStorage.setItem(providerConfig.tokenKey, e.target.value);
                              forceUpdate();
                            }}
                            placeholder={getTranslation(providerConfig.tokenPlaceholder)}
                          />
                        </div>
                      )}
                    {activeSnippetProvider === 'local' && (
                      <div className="flex flex-col gap-3 border-t border-border/60 pt-4">
                        <label className="text-[13px] font-medium text-foreground">
                          {t('pages.settings.localDatabase')}
                        </label>
                        <div className="flex gap-2">
                          <Button variant="outline" onClick={handleExport} className="flex-1">
                            <Download className="size-4 mr-2" />
                            {t('pages.settings.export')}
                          </Button>
                          <Button
                            variant="outline"
                            onClick={() => fileInputRef.current?.click()}
                            className="flex-1"
                          >
                            <Upload className="size-4 mr-2" />
                            {t('pages.settings.import')}
                          </Button>
                          <input
                            ref={fileInputRef}
                            type="file"
                            accept=".json"
                            onChange={handleImport}
                            className="hidden"
                          />
                        </div>
                        <p className="text-[11px] text-muted-foreground">
                          {t('pages.settings.localDatabaseDescription')}
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>{t('pages.settings.newSnippetDefaults')}</CardTitle>
                    <CardDescription>
                      {t('pages.settings.defaultBehaviorForNewSnippets')}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <DynamicSettings
                      settings={snippetDefaultSettings as Record<string, unknown>}
                      onChange={handleChange}
                    />
                  </CardContent>
                </Card>

                <Card className="lg:col-span-2">
                  <CardHeader>
                    <CardTitle>{t('pages.settings.sidebarAndFiles')}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <DynamicSettings
                      settings={snippetLayoutSettings as Record<string, unknown>}
                      onChange={handleChange}
                    />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="editor" className="mt-0">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className="space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle>{t('pages.settings.editor')}</CardTitle>
                      <CardDescription>
                        {t('pages.settings.editorSpecificSettings')}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <DynamicSettings
                        settings={editorDisplaySettings as Record<string, unknown>}
                        path="editor"
                        onChange={handleChange}
                      />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>{t('pages.settings.indentationAndFormatting')}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <DynamicSettings
                        settings={editorFormattingSettings as Record<string, unknown>}
                        path="editor"
                        onChange={handleChange}
                      />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader>
                      <CardTitle>{t('pages.settings.externalEditor')}</CardTitle>
                      <CardDescription>
                        {t('pages.settings.externalEditorDescription')}
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div>
                        <label className="mb-1 block text-[13px] font-medium text-foreground">
                          {t('pages.settings.editorCommand')}
                        </label>
                        <Input
                          type="text"
                          value={externalEditor.command}
                          placeholder="code"
                          onChange={(e) => handleChange('externalEditor.command', e.target.value)}
                        />
                        <p className="mt-1 text-[11px] text-muted-foreground">
                          {t('pages.settings.editorCommandHint')}
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>

                <Card className="lg:sticky lg:top-4 self-start">
                  <CardHeader>
                    <CardTitle>{t('pages.settings.preview')}</CardTitle>
                    <CardDescription>
                      {t('pages.settings.basicEditorSettingsPreview')}
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <MonacoEditor
                      options={{
                        ...EDITOR_OPTIONS,
                        ...settings.editor,
                        readOnly: false,
                      }}
                      height="400px"
                      theme={getEditorTheme()}
                      beforeMount={(monaco) => defineEditorThemes(monaco)}
                      defaultLanguage={'javascript'}
                      defaultValue={`type Note = { id: string; title: string; tags?: string[] };

const normalizeTags = (tags: string[] = []) =>
  Array.from(new Set(tags.map((t) => t.trim().toLowerCase()))).filter(Boolean);

function createNote(title: string, tags?: string[]): Note {
  return {
    id: crypto.randomUUID(),
    title: title.trim(),
    tags: normalizeTags(tags),
  };
}

console.log(createNote('Gisto Settings', ['UI', 'ui', ' Editor ']));`}
                    />
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="fonts" className="mt-0">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>{t('pages.settings.fonts')}</CardTitle>
                    <CardDescription>{t('pages.settings.fontsDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <DynamicSettings
                      settings={fontSettings as Record<string, unknown>}
                      onChange={handleChange}
                    />
                    <DynamicSettings
                      settings={{ fontFamily: editor.fontFamily }}
                      path="editor"
                      onChange={handleChange}
                    />
                    <Button variant="outline" size="sm" onClick={handleResetFonts}>
                      {t('pages.settings.resetFontsToDefaults')}
                    </Button>
                  </CardContent>
                </Card>

                <Card className="lg:sticky lg:top-4 self-start">
                  <CardHeader>
                    <CardTitle>{t('pages.settings.preview')}</CardTitle>
                    <CardDescription>{t('pages.settings.fontsDescription')}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                        <span>{t('pages.settings.headingFont')}</span>
                        <span className="font-heading truncate text-foreground">
                          {settings.headingFont}
                        </span>
                      </div>
                      <h3 className="font-heading mt-1.5 text-3xl font-semibold leading-tight">
                        {t('pages.settings.fontsPreviewHeading')}
                      </h3>
                      <p className="font-heading mt-1 text-sm leading-relaxed text-muted-foreground">
                        {t('pages.settings.fontsPreviewBody')}
                      </p>
                    </div>

                    <Separator />

                    <div>
                      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                        <span>{t('pages.settings.bodyFont')}</span>
                        <span className="truncate text-foreground">{settings.bodyFont}</span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed">
                        {t('pages.settings.fontsPreviewBody')}
                      </p>
                    </div>

                    <Separator />

                    <div>
                      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                        <span>{t('pages.settings.numbersFont')}</span>
                        <span className="font-numbers truncate text-foreground">
                          {settings.numbersFont}
                        </span>
                      </div>
                      <div className="font-numbers mt-1.5 text-2xl font-semibold tracking-wide">
                        0123456789
                      </div>
                      <div className="font-numbers mt-0.5 text-sm text-muted-foreground">
                        128 &middot; 12.4k &middot; 98.6%
                      </div>
                    </div>

                    <Separator />

                    <div>
                      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                        <span>{t('pages.settings.editorFont')}</span>
                        <span
                          className="truncate text-foreground"
                          style={{ fontFamily: settings.editor.fontFamily }}
                        >
                          {settings.editor.fontFamily}
                        </span>
                      </div>
                      <pre
                        className="mt-1.5 overflow-x-auto rounded-md bg-muted p-3 text-xs leading-relaxed"
                        style={{ fontFamily: settings.editor.fontFamily }}
                      >
                        {`const greet = (name: string): string => {
  return \`Hello, \${name}!\`;
};`}
                      </pre>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="ai" className="mt-0">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <Card>
                  <CardHeader>
                    <CardTitle>{t('pages.settings.aiAssistant')}</CardTitle>
                    <CardDescription>{t('pages.settings.configureAiModels')}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <DynamicSettings
                      settings={{ ...ai } as Record<string, unknown>}
                      path="ai"
                      onChange={handleChange}
                    />
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>{t('pages.settings.promptAssistant')}</CardTitle>
                    <CardDescription>{t('pages.settings.interactWithAiDirectly')}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <p className="text-[13px] leading-relaxed text-muted-foreground">
                      {t('pages.settings.openAiChatDescription')}
                    </p>
                    <Button onClick={() => setChatOpen(true)} className="w-full gap-2">
                      <Sparkles className="size-4" />
                      {t('pages.settings.openAiChat')}
                    </Button>
                  </CardContent>
                </Card>

                <AIChatDialog
                  open={chatOpen}
                  onOpenChange={setChatOpen}
                  messages={chatMessages}
                  onSend={handleChatSend}
                  onClear={() => setChatMessages([])}
                  isLoading={chatLoading}
                />

                <p className="col-span-full flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground/70">
                  <Scale className="mt-0.5 size-3 shrink-0 text-primary" />
                  All product names, logos, and brands are property of their respective owners. All company, product, and service names used on this page are for identification purposes only. Use of these names, logos, and brands does not imply endorsement.
                </p>
              </div>
            </TabsContent>
          </div>
        </Tabs>
      </PageContent>
    </div>
  );
};
