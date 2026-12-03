import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';

import { Editor } from '@/components/layout/pages/snippet/content/editor.tsx';
import { Header } from '@/components/layout/pages/snippet/content/header.tsx';
import { useStoreValue } from '@/lib/store/globalState.ts';
import { SnippetFileType, SnippetSingleType } from '@/types/snippet.ts';

export const File = ({
  file,
  snippet,
  defaultPreview,
}: {
  file: SnippetFileType;
  snippet: SnippetSingleType;
  /** Overrides the user setting, e.g. to open kind sources as raw code. */
  defaultPreview?: boolean;
}) => {
  const settings = useStoreValue('settings');
  const [collapsed, setCollapsed] = useState(settings.filesCollapsedByDefault);
  const [preview, setPreview] = useState(
    defaultPreview ?? settings.filesPreviewEnabledByDefault ?? false
  );

  return (
    <>
      <Header
        preview={preview}
        setPreview={setPreview}
        file={file}
        snippet={snippet}
        collapsed={collapsed}
        setCollapsed={setCollapsed}
      />
      <AnimatePresence initial={false}>
        {!collapsed ? (
          <motion.div
            key="editor-container"
            className="mb-3 overflow-auto rounded-lg border border-border/50 bg-card/40 px-4 py-2 font-mono"
            initial={{ opacity: 0, y: -20, height: 0 }}
            animate={{ opacity: 1, height: 'auto', y: 0 }}
            exit={{ opacity: 0, y: -10, height: 0 }}
            transition={{ duration: 0.3, ease: 'easeInOut' }}
          >
            <Editor preview={preview} file={file} snippet={snippet} />
          </motion.div>
        ) : (
          <div className="mb-3" />
        )}
      </AnimatePresence>
    </>
  );
};
