import { listen, UnlistenFn } from '@tauri-apps/api/event';
import { useRouter, Outlet } from 'dirty-react-router';
import * as React from 'react';
import { useEffect } from 'react';

import { CommandPalette } from '@/components/command-palette-modal.tsx';
import { isTauri } from '@/components/isTauri.ts';
import { KeyboardShortcutsModal } from '@/components/keyboard-shortcuts-modal.tsx';
import { Navigation } from '@/components/layout/navigation/main';
import { Lists } from '@/components/layout/navigation/snippets-list';
import { PATHS_WITHOUT_SNIPPET_LIST } from '@/constants';
import { doReload } from '@/constants/shortcuts.ts';
import { useKeybindings } from '@/hooks/use-keyboard-shortcuts.tsx';
import { useIsMobile } from '@/hooks/use-mobile.tsx';
import { setSnippetOpenInEditor, updateSettings, useStoreValue } from '@/lib/store/globalState.ts';
import { cn } from '@/utils';

export const MainLayout = () => {
  const settings = useStoreValue('settings');
  const [isCollapsed, setIsCollapsed] = React.useState(settings.sidebarCollapsedByDefault);
  const { path } = useRouter();
  const isMobile = useIsMobile();

  const {
    showShortcutsModal,
    setShowShortcutsModal,
    showCommandPalette,
    setShowCommandPalette,
    navigate,
  } = useKeybindings();

  const handleNavigate = (target: string) => {
    if (target === 'reload') {
      doReload();
    } else if (target) {
      navigate(target);
    }
  };

  const isListHidden =
    (isMobile && path.startsWith('/snippets/')) ||
    PATHS_WITHOUT_SNIPPET_LIST.includes(path) ||
    path.startsWith('/edit/');

  useEffect(() => {
    updateSettings({ sidebarCollapsedByDefault: isCollapsed });
  }, [isCollapsed]);

  useEffect(() => {
    if (!isTauri()) {
      return;
    }

    let unlisten: UnlistenFn | undefined;
    listen<{ snippetId: string }>('editor-file-closed', (event) => {
      setSnippetOpenInEditor(event.payload.snippetId, false);
    }).then((fn) => {
      unlisten = fn;
    });

    return () => {
      unlisten?.();
    };
  }, []);

  return (
    <div
      data-testid="layout"
      className="sticky h-dvh w-screen overflow-hidden border-t border-border/60 bg-background text-foreground"
    >
      <div className="flex h-full">
        <aside
          className={cn(
            'h-full shrink-0 border-r border-border/60 bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-out',
            isCollapsed ? 'w-[60px]' : 'w-[232px]'
          )}
        >
          <Navigation isCollapsed={isCollapsed} />
        </aside>

        {isListHidden ? null : (
          <div className="h-full w-[336px] shrink-0 border-r border-border/60 bg-card/40">
            <Lists isCollapsed={isCollapsed} setIsCollapsed={setIsCollapsed} />
          </div>
        )}

        <Outlet setIsCollapsed={setIsCollapsed} isCollapsed={isCollapsed} />
        <KeyboardShortcutsModal open={showShortcutsModal} onOpenChange={setShowShortcutsModal} />
        <CommandPalette
          open={showCommandPalette}
          onOpenChange={setShowCommandPalette}
          onNavigate={handleNavigate}
        />
      </div>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-30 bg-grain opacity-[0.015] mix-blend-overlay"
      />
    </div>
  );
};
