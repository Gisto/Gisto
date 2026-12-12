import { ITEMS_PER_PAGE } from '@/constants';
import { LANGUAGE_TO_EXTENSION } from '@/constants/language-extensions.ts';
import { snippetService } from '@/lib/providers/snippet-service.ts';
import { guessLanguage } from '@/lib/providers/snippet-utils.ts';
import {
  MANIFEST_FILENAME,
  TODO_FILENAME,
  KANBAN_FILENAME,
  DOC_FILENAME,
  FLASHCARDS_FILENAME,
  serializeManifest,
  findManifestFile,
  getManifest,
  getDocDone,
  isOrderedDoc,
  getSnippetKind,
  getVisibleSnippetKind,
  parseTodoList,
  serializeTodoList,
  findTodoFile,
  parseBoard,
  serializeBoard,
  moveBoardCard,
  findKanbanFile,
  parseDoc,
  serializeDoc,
  findDocFile,
  docEntryKeys,
  parseFlashcards,
  serializeFlashcards,
  findFlashcardsFile,
  withKindFile,
  findKindFile,
  isStructuredSnippetKind,
  KIND_FILENAMES,
  KIND_LANGUAGES,
  STRUCTURED_SNIPPET_KINDS,
} from '@/lib/snippet-kinds';
import { globalState } from '@/lib/store/globalState.ts';
import {
  SnippetEnrichedType,
  SnippetFileType,
  SnippetSingleType,
  SnippetType,
} from '@/types/snippet.ts';

const tagsRegex = /#(\d*[A-Za-z_\-0-9]+\d*)/g;

export {
  MANIFEST_FILENAME,
  TODO_FILENAME,
  KANBAN_FILENAME,
  DOC_FILENAME,
  FLASHCARDS_FILENAME,
  serializeManifest,
  findManifestFile,
  getManifest,
  getDocDone,
  isOrderedDoc,
  getSnippetKind,
  parseTodoList,
  serializeTodoList,
  findTodoFile,
  parseBoard,
  serializeBoard,
  moveBoardCard,
  findKanbanFile,
  parseDoc,
  serializeDoc,
  findDocFile,
  docEntryKeys,
  parseFlashcards,
  serializeFlashcards,
  findFlashcardsFile,
  withKindFile,
  findKindFile,
  isStructuredSnippetKind,
  KIND_FILENAMES,
  KIND_LANGUAGES,
  STRUCTURED_SNIPPET_KINDS,
};

export const removeTags = (title: string) => {
  if (!title) {
    return 'unknown';
  }

  const tags = title.match(tagsRegex);
  return tags ? title.trim().split(tags[0])[0] : title;
};

export const getTags = (title: string): string[] => {
  if (!title) {
    return [];
  }

  const tags = title.match(tagsRegex);

  return tags || [];
};

export const processSnippet = (snippet: SnippetType): SnippetEnrichedType => {
  const description = snippet.description ?? 'Untitled';
  const files = Object.values(snippet.files).filter((file) => file.filename !== MANIFEST_FILENAME);

  return {
    ...snippet,
    id: snippet.id,
    kind: getVisibleSnippetKind(snippet.files),
    description: description,
    isUntitled: !description,
    tags: getTags(description),
    title: removeTags(description),
    languages: files
      .map((file) => {
        const lang = file?.language;
        if (typeof lang === 'string') {
          return { name: lang, color: 'white' as const };
        }
        return lang || { name: 'Text', color: 'white' as const };
      })
      .reduce((acc: { name: string; color: string }[], lang) => {
        if (
          typeof lang === 'object' &&
          lang !== null &&
          !acc.some((item) => item.name === lang.name)
        ) {
          acc.push({ name: lang.name, color: lang.color || 'white' });
        }

        return acc;
      }, []),
    files: files.map((file) => ({
      ...file,
      text: file.content,
    })) as unknown as SnippetEnrichedType['files'],
  };
};

export const mergeSyncedSnippet = (
  enriched: SnippetEnrichedType,
  updated: SnippetSingleType
): SnippetEnrichedType =>
  processSnippet({
    ...enriched,
    id: updated.id,
    description: updated.description,
    html_url: updated.html_url,
    files: updated.files,
    comments: enriched.comments,
    isPublic: enriched.isPublic,
    createdAt: enriched.createdAt,
    starred: enriched.starred,
    stars: enriched.stars,
  } as SnippetType);

export const getLanguageName = (file: SnippetFileType): string => {
  if (!file?.language) return '';
  return typeof file.language === 'string' ? file.language : file.language.name;
};

const snippetSignature = (snippet: SnippetEnrichedType) =>
  JSON.stringify({
    id: snippet.id,
    description: snippet.description,
    isPublic: snippet.isPublic,
    starred: snippet.starred,
    stars: snippet.stars,
    createdAt: snippet.createdAt,
    files: (snippet.files as unknown as Array<Record<string, unknown>>).map((file) => ({
      filename: file.filename,
      language:
        typeof file.language === 'string'
          ? file.language
          : (file.language as { name?: string } | undefined)?.name,
      raw_url: file.raw_url,
      size: file.size,
      text: file.text,
    })),
    comments: snippet.comments?.edges?.length ?? 0,
  });

export const fetchAndUpdateSnippets = async () => {
  const allFetchedSnippetIds = new Set<string>();
  const hadSnippets = globalState.getState().snippets.length > 0;

  if (!hadSnippets) {
    globalState.setState({ isLoading: true, loadingProgress: 0 });
  }

  const applyFetched = (fetchedById: Map<string, SnippetEnrichedType>, final: boolean) => {
    const currentSnippets = globalState.getState().snippets;
    let changed = final && currentSnippets.length !== fetchedById.size;

    const merged = currentSnippets
      .filter((snippet) => !final || allFetchedSnippetIds.has(snippet.id))
      .map((existingSnippet) => {
        const fetched = fetchedById.get(existingSnippet.id);
        if (!fetched) {
          if (final) changed = true;
          return existingSnippet;
        }
        if (snippetSignature(existingSnippet) !== snippetSignature(fetched)) {
          changed = true;
          return fetched;
        }
        return existingSnippet;
      });

    for (const [id, snippet] of fetchedById) {
      if (!merged.some((item) => item.id === id)) {
        merged.push(snippet);
        changed = true;
      }
    }

    if (changed) {
      globalState.setState({
        snippets: merged.sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        ),
      });
    }
  };

  try {
    let hasNextPage = true;
    let cursor: string | null = null;
    let totalFetched = 0;
    let totalCount = 0;
    const fetchedById = new Map<string, SnippetEnrichedType>();

    while (hasNextPage) {
      const snippetsPage = await snippetService.fetchSnippets(cursor);
      totalFetched += snippetsPage.nodes.length;

      if (!totalCount && snippetsPage.totalCount) {
        totalCount = snippetsPage.totalCount;
        globalState.setState({ totalSnippetCount: totalCount });
      }

      if (!hadSnippets) {
        const progress = totalCount
          ? Math.min(90, Math.round((totalFetched / totalCount) * 100))
          : Math.min(90, Math.round((totalFetched / (totalFetched + ITEMS_PER_PAGE)) * 100));
        globalState.setState({ loadingProgress: progress });
      }

      snippetsPage.nodes
        .map((snippet) => processSnippet(snippet))
        .forEach((snippet) => {
          allFetchedSnippetIds.add(snippet.id);
          fetchedById.set(snippet.id, snippet);
        });

      if (!hadSnippets) {
        applyFetched(fetchedById, false);
      }

      hasNextPage = snippetsPage.pageInfo.hasNextPage;
      cursor = snippetsPage.pageInfo.endCursor;

      if (snippetsPage.nodes.length < ITEMS_PER_PAGE) {
        break;
      }
    }

    applyFetched(fetchedById, true);
  } catch (error) {
    console.error('Error fetching snippets:', error);
  } finally {
    globalState.setState({ isLoading: false, loadingProgress: 100 });
  }
};

export const getFileExtension = (file: SnippetFileType): string =>
  file.filename.split('.').reverse()[0];

export type SnippetFileDraft = {
  filename: string;
  content: string | null;
  language?: string;
};

// the extension to append so the filename detects `language`, undefined if it already does
const missingExtension = (filename: string, language?: string): string | undefined => {
  if (!language) return undefined;
  // Text is the fallback label: dotless names like `c`, `go` or `dockerfile` must not get .txt
  if (language === 'Text') return undefined;
  const extension = LANGUAGE_TO_EXTENSION[language];
  if (!extension) return undefined;
  const current = getFileExtension({ filename } as SnippetFileType).toLowerCase();
  return current === extension || guessLanguage(current) === language ? undefined : extension;
};

const withLanguageExtension = (filename: string, language?: string): string => {
  const extension = missingExtension(filename, language);
  return extension ? `${filename}.${extension}` : filename;
};

export const getFilesNeedingLanguageExtension = (
  files: Pick<SnippetFileDraft, 'filename' | 'language'>[]
): { filename: string; extension: string }[] =>
  files.flatMap(({ filename, language }) => {
    const extension = missingExtension(filename, language);
    if (!extension) return [];
    // save-time rename is skipped when another file owns the target name; don't promise it
    if (files.some((other) => other.filename === `${filename}.${extension}`)) return [];
    return [{ filename, extension }];
  });

export const isPDF = (file: SnippetFileType): boolean =>
  file?.type === 'application/pdf' && getFileExtension(file) === 'pdf';

export const isHTML = (file: SnippetFileType): boolean =>
  getLanguageName(file).toLowerCase() === 'html';

export const isCSV = (file: SnippetFileType): boolean =>
  getLanguageName(file).toLowerCase() === 'csv';

export const isTSV = (file: SnippetFileType): boolean => file?.type === 'text/tab-separated-values';

export const isImage = (file: SnippetFileType): boolean => file?.type?.startsWith('image/');

export const isJson = (file: SnippetFileType): boolean =>
  getLanguageName(file).toLowerCase() === 'json';

export const isMarkdown = (file: SnippetFileType): boolean =>
  getLanguageName(file).toLowerCase() === 'markdown';

export const isOpenApi = (file: SnippetFileType): boolean => {
  const lang = getLanguageName(file).toLowerCase();
  return lang === 'oasv2-json' || lang === 'oasv3-json';
};

export const isLaTex = (file: SnippetFileType): boolean => {
  return getLanguageName(file)?.toLowerCase() === 'tex';
};

export const isGeoJson = (file: SnippetFileType): boolean =>
  isJson(file) && getFileExtension(file) === 'geojson';

export const previewAvailable = (file: SnippetFileType): boolean =>
  isPDF(file) ||
  isHTML(file) ||
  isImage(file) ||
  isCSV(file) ||
  isTSV(file) ||
  isJson(file) ||
  isMarkdown(file) ||
  isLaTex(file) ||
  isOpenApi(file);

export const formatSnippetForSaving = (
  snippet: {
    description: string;
    isPublic: boolean;
    files: SnippetFileDraft[];
    tags?: string[];
  },
  edit: SnippetSingleType | null = null,
  applyLanguageExtensions = false
) => {
  const updatedFiles: SnippetFileDraft[] = edit
    ? [
        ...snippet.files,
        ...Object.keys(edit.files)
          .filter((filename) => !snippet.files.some((file) => file.filename === filename))
          .map((filename) => ({ filename, content: null })),
      ]
    : snippet.files;

  // assign final keys first so a renamed file never hijacks a name another live file owns
  const keys = new Map<string, string>();
  const reserved = new Set(
    updatedFiles.filter((file) => file.content !== null).map((file) => file.filename)
  );
  for (const { filename, language } of updatedFiles) {
    let key = applyLanguageExtensions ? withLanguageExtension(filename, language) : filename;
    if (key !== filename && (reserved.has(key) || keys.has(key))) {
      key = filename;
    }
    keys.set(filename, key);
  }

  const files: { [key: string]: { content: string } | null } = {};
  for (const { filename, content } of updatedFiles) {
    const key = keys.get(filename) ?? filename;
    if (content === null) {
      if (files[key] === undefined) {
        files[key] = null;
      }
      continue;
    }
    files[key] = { content };
    // edit mode removes the original so the provider renames instead of duplicating,
    // but only when the original name actually exists on the server
    if (
      edit &&
      key !== filename &&
      Object.hasOwn(edit.files, filename) &&
      files[filename] === undefined
    ) {
      files[filename] = null;
    }
  }

  return {
    description: snippet.description + (snippet.tags?.length ? ` ${snippet.tags.join(' ')}` : ''),
    isPublic: snippet.isPublic,
    files,
  };
};
