import { findKindFile, KIND_FILENAMES } from './registry.ts';

import { SnippetFileType } from '@/types/snippet.ts';

export const TEMPLATE_FILENAME = KIND_FILENAMES.template;

/** Unique placeholder names in order of first appearance. */
export const parsePlaceholders = (content: string): string[] => {
  const names = new Set<string>();

  for (const match of content.matchAll(/\{\{\s*([^{}]+?)\s*\}\}/g)) {
    const name = match[1].trim();
    if (name) names.add(name);
  }

  return [...names];
};

/**
 * Replaces placeholders that have a non-empty value. Empty or missing values
 * keep the original `{{name}}`, so unfilled fields stay visible in the result.
 */
export const fillTemplate = (content: string, values: Record<string, string>): string =>
  content.replace(/\{\{\s*([^{}]+?)\s*\}\}/g, (token, rawName: string) => {
    const value = values[rawName.trim()];
    return value && value.trim() ? value : token;
  });

export const findTemplateFile = (
  files: Record<string, SnippetFileType>
): SnippetFileType | undefined => findKindFile(files, 'template');
