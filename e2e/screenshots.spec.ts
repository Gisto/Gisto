import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { test, type Page } from '@playwright/test';

import { loginWithLocal } from './test-utils';

const OUT_DIR = 'e2e/screenshots';
const RAW_DIR = join(OUT_DIR, '.raw');
const FRAME_WIDTH = 1920;
const FRAME_HEIGHT = 1080;
const FRAME_BAR_HEIGHT = 40;
const FRAME_BORDER = 1;
const APP_WIDTH = FRAME_WIDTH - FRAME_BORDER * 2;
const APP_HEIGHT = FRAME_HEIGHT - FRAME_BAR_HEIGHT - FRAME_BORDER * 2;
const MOCK_COUNT = 60;
const DEMO_ID = 'local_screenshot_demo';
const SPECIAL_IDS = {
  todo: 'local_screenshot_todo',
  kanban: 'local_screenshot_kanban',
  doc: 'local_screenshot_doc',
  flashcards: 'local_screenshot_flashcards',
  template: 'local_screenshot_template',
} as const;

const SPECIAL_CONTENT = {
  todo: ['- [x] Set up project', '- [ ] Write docs', '- [ ] Ship release'].join('\n'),
  kanban: JSON.stringify(
    {
      columns: [
        { title: 'To do', cards: [{ title: 'Write docs', labels: ['docs'] }] },
        { title: 'Done', cards: [{ title: 'Set up project', priority: 'high' }] },
      ],
    },
    null,
    2
  ),
  doc: [
    '# Release checklist',
    '',
    '## Before shipping',
    '',
    '1. Run tests',
    '2. Update docs',
    '3. Tag release',
  ].join('\n'),
  flashcards: JSON.stringify(
    {
      cards: [
        { front: 'What is Gisto?', back: 'A code snippet manager' },
        {
          front: 'Which languages can snippets use?',
          back: 'Many',
          options: ['JavaScript', 'Python', 'All of the above'],
          answers: [2],
        },
      ],
    },
    null,
    2
  ),
  template: [
    'Write a {{tone}} explanation of {{topic}} for {{audience}}.',
    '',
    'Format: {{format}}',
    'Length: about {{length}} words.',
  ].join('\n'),
};

const SPECIAL_TEMPLATE_OPTIONS = {
  tone: ['friendly', 'professional', 'concise'],
};
const THEMES = ['light', 'dark'] as const;

const SLOTS = [
  'login',
  'dashboard-list',
  'dashboard-tags',
  'dashboard-languages',
  'dashboard-tags-filter',
  'snippet',
  'preview-code',
  'preview-json',
  'preview-markdown',
  'new-snippet',
  'edit-snippet',
  'markdown-editor',
  'kind-snippet',
  'kind-todo',
  'kind-kanban',
  'kind-doc',
  'kind-flashcards',
  'kind-template',
  'snippet-todo',
  'snippet-kanban',
  'snippet-doc',
  'snippet-flashcards',
  'snippet-template',
  'settings-appearance',
  'settings-snippets',
  'settings-editor',
  'settings-fonts',
  'settings-ai',
  'about',
] as const;

const LIST_VIEWS = [
  { name: 'list', label: 'list' },
  { name: 'tags', label: 'tags' },
  { name: 'languages', label: 'languages' },
];

const SETTINGS_TABS = [
  { name: 'appearance', label: 'Appearance' },
  { name: 'snippets', label: 'Snippets' },
  { name: 'editor', label: 'Editor' },
  { name: 'fonts', label: 'Fonts' },
  { name: 'ai', label: 'AI Assistant' },
];

const SNIPPET_KINDS = [
  { name: 'snippet', label: 'Snippet' },
  { name: 'todo', label: 'To-do list' },
  { name: 'kanban', label: 'Kanban board' },
  { name: 'doc', label: 'Structured doc' },
  { name: 'flashcards', label: 'Flashcards' },
  { name: 'template', label: 'Template' },
];

async function setTheme(page: Page, theme: string) {
  await page.evaluate((theme) => {
    const key = 'gisto-app-settings';
    const settings = JSON.parse(localStorage.getItem(key) || '{}');
    settings.theme = theme;
    settings.filesPreviewEnabledByDefault = true;
    settings.jsonPreviewCollapsedByDefault = false;
    localStorage.setItem(key, JSON.stringify(settings));
  }, theme);
}

const demoFile = (filename: string, content: string, language: string) => ({
  filename,
  content,
  language,
  encoding: 'text',
  raw_url: '',
  size: content.length,
  truncated: false,
  type: 'file',
});

function seedDemoSnippet(page: Page): Promise<void> {
  const now = new Date().toISOString();
  const file = demoFile;

  const snippet = {
    id: DEMO_ID,
    description: 'Fetch helper with debounced search #api #utils',
    isPublic: true,
    starred: true,
    stars: 24,
    createdAt: now,
    updatedAt: now,
    files: {
      'app.ts': file(
        'app.ts',
        [
          "import { debounce } from './utils';",
          '',
          'type User = { id: number; name: string };',
          '',
          'const SEARCH_DEBOUNCE_MS = 300;',
          '',
          'export async function searchUsers(query: string): Promise<User[]> {',
          '  const res = await fetch(`/api/users?q=${encodeURIComponent(query)}`);',
          '  if (!res.ok) throw new Error(`Request failed: ${res.status}`);',
          '  return res.json();',
          '}',
          '',
          'export const debouncedSearch = debounce(searchUsers, SEARCH_DEBOUNCE_MS);',
        ].join('\n'),
        'TypeScript'
      ),
      'utils.ts': file(
        'utils.ts',
        [
          'export function debounce<Args extends unknown[]>(',
          '  fn: (...args: Args) => unknown,',
          '  delay: number',
          ') {',
          '  let timer: ReturnType<typeof setTimeout> | undefined;',
          '  return (...args: Args) => {',
          '    clearTimeout(timer);',
          '    timer = setTimeout(() => fn(...args), delay);',
          '  };',
          '}',
        ].join('\n'),
        'TypeScript'
      ),
      'package.json': file(
        'package.json',
        JSON.stringify(
          {
            name: 'user-search',
            version: '1.2.0',
            private: true,
            type: 'module',
            scripts: { dev: 'vite', build: 'tsc && vite build', test: 'vitest run' },
            dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' },
            devDependencies: { typescript: '^5.8.0', vite: '^7.0.0' },
          },
          null,
          2
        ),
        'JSON'
      ),
      'README.md': file(
        'README.md',
        [
          '# User search',
          '',
          'Small helper for debounced user search.',
          '',
          '## Usage',
          '',
          '```ts',
          "const users = await searchUsers('alex');",
          '```',
          '',
          '- `searchUsers(query)` fetches users from the API',
          '- `debouncedSearch` wraps it with a 300ms delay',
          '',
          '> Tip: debounce prevents a request on every keystroke.',
        ].join('\n'),
        'Markdown'
      ),
    },
  };

  return page.evaluate(
    (snippet) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('GistoDB');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const tx = req.result.transaction('snippets', 'readwrite');
          tx.objectStore('snippets').put(snippet);
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    snippet
  );
}

function seedSpecialSnippets(page: Page): Promise<void> {
  const now = new Date().toISOString();
  const file = demoFile;

  const snippets = [
    {
      id: SPECIAL_IDS.todo,
      description: 'Release checklist #todo #workflow',
      files: {
        '.config-manifest.json': file(
          '.config-manifest.json',
          JSON.stringify({ type: 'todo' }),
          'JSON'
        ),
        'todo.md': file('todo.md', SPECIAL_CONTENT.todo, 'Markdown'),
      },
    },
    {
      id: SPECIAL_IDS.kanban,
      description: 'Sprint board #kanban #project',
      files: {
        '.config-manifest.json': file(
          '.config-manifest.json',
          JSON.stringify({ type: 'kanban' }),
          'JSON'
        ),
        'board.json': file('board.json', SPECIAL_CONTENT.kanban, 'JSON'),
      },
    },
    {
      id: SPECIAL_IDS.doc,
      description: 'Release process #doc #guide',
      files: {
        '.config-manifest.json': file(
          '.config-manifest.json',
          JSON.stringify({ type: 'doc', ordered: true }),
          'JSON'
        ),
        'doc.md': file('doc.md', SPECIAL_CONTENT.doc, 'Markdown'),
      },
    },
    {
      id: SPECIAL_IDS.flashcards,
      description: 'Study cards #flashcards #learning',
      files: {
        '.config-manifest.json': file(
          '.config-manifest.json',
          JSON.stringify({ type: 'flashcards' }),
          'JSON'
        ),
        'cards.json': file('cards.json', SPECIAL_CONTENT.flashcards, 'JSON'),
      },
    },
    {
      id: SPECIAL_IDS.template,
      description: 'Prompt template #template #ai',
      files: {
        '.config-manifest.json': file(
          '.config-manifest.json',
          JSON.stringify({ type: 'template', options: SPECIAL_TEMPLATE_OPTIONS }),
          'JSON'
        ),
        'template.md': file('template.md', SPECIAL_CONTENT.template, 'Markdown'),
      },
    },
  ].map((snippet) => ({
    id: snippet.id,
    description: snippet.description,
    isPublic: true,
    starred: false,
    stars: 0,
    createdAt: now,
    updatedAt: now,
    files: snippet.files,
  }));

  return page.evaluate(
    (snippets) =>
      new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('GistoDB');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const tx = req.result.transaction('snippets', 'readwrite');
          const store = tx.objectStore('snippets');
          snippets.forEach((snippet) => store.put(snippet));
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        };
      }),
    snippets
  );
}

async function frame(page: Page, rawPath: string, outPath: string, theme: 'light' | 'dark') {
  const b64 = readFileSync(rawPath).toString('base64');
  const dark = theme === 'dark';
  const barBg = dark ? 'hsl(240 7% 6%)' : 'hsl(240 20% 99%)';
  const border = dark ? '#2f2f35' : '#dcdce0';

  await page.setContent(
    `<!doctype html><html><head><style>
      *{margin:0;box-sizing:border-box}
      #frame{width:${FRAME_WIDTH}px;border-radius:10px;overflow:hidden;border:${FRAME_BORDER}px solid ${border};background:${barBg}}
      .bar{height:${FRAME_BAR_HEIGHT}px;display:flex;align-items:center;padding:0 14px;background:${barBg}}
      .dots{display:flex;gap:8px}
      .dots i{width:12px;height:12px;border-radius:50%;display:block}
      img{display:block;width:${APP_WIDTH}px}
    </style></head><body>
      <div id="frame">
        <div class="bar"><div class="dots"><i style="background:#ff5f57"></i><i style="background:#febc2e"></i><i style="background:#28c840"></i></div></div>
        <img src="data:image/png;base64,${b64}">
      </div>
    </body></html>`
  );

  await page.locator('#frame').screenshot({ path: outPath, omitBackground: true });
}

test.skip(!process.env.SCREENSHOTS, 'screenshots are opt-in (run `pnpm screenshots`)');

test.use({ viewport: { width: APP_WIDTH, height: APP_HEIGHT }, deviceScaleFactor: 2 });

test('capture all pages in light and dark', async ({ page }) => {
  test.setTimeout(600_000);
  rmSync(OUT_DIR, { recursive: true, force: true });
  for (const theme of THEMES) mkdirSync(join(RAW_DIR, theme), { recursive: true });

  for (const theme of THEMES) {
    await page.goto('/');
    await setTheme(page, theme);
    await page.reload();
    await page.waitForSelector('text=Local');
    await page.waitForTimeout(300);
    await page.screenshot({ path: `${RAW_DIR}/${theme}/login.png` });
  }

  await loginWithLocal(page);

  page.once('dialog', (dialog) => dialog.accept());
  await page.evaluate(
    (count) =>
      (window as unknown as { generateMockData: (n: number) => Promise<void> }).generateMockData(
        count
      ),
    MOCK_COUNT
  );
  await seedDemoSnippet(page);
  await seedSpecialSnippets(page);

  const simplePages = [
    { name: 'snippet', path: `/snippets/${DEMO_ID}` },
    { name: 'new-snippet', path: '/new-snippet' },
    { name: 'edit-snippet', path: `/edit/${DEMO_ID}` },
    { name: 'about', path: '/about' },
  ];

  for (const theme of THEMES) {
    await setTheme(page, theme);

    await page.goto('/');
    await page.waitForSelector('text=New snippet');
    await page.waitForTimeout(1000);
    for (const { name, label } of LIST_VIEWS) {
      await page.getByRole('button', { name: label, exact: true }).click();
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${RAW_DIR}/${theme}/dashboard-${name}.png` });
    }
    await page.getByRole('button', { name: 'list', exact: true }).click();

    await page.getByTestId('tag-api').click();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${RAW_DIR}/${theme}/dashboard-tags-filter.png` });
    await page.getByTestId('tag-api').click();

    for (const { name, path } of simplePages) {
      await page.goto(path);
      await page.waitForSelector('text=New snippet');
      await page.waitForSelector('.monaco-editor', { timeout: 10_000 }).catch(() => undefined);
      await page.waitForTimeout(1000);
      await page.screenshot({ path: `${RAW_DIR}/${theme}/${name}.png` });
    }

    await page.goto(`/edit/${DEMO_ID}`);
    await page.waitForSelector('.monaco-editor', { timeout: 10_000 });
    await page
      .locator('input#file')
      .nth(3)
      .locator('xpath=../..')
      .getByRole('button', { name: 'expand' })
      .click();
    await page.locator('[role="dialog"] .markdown-body').waitFor();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${RAW_DIR}/${theme}/markdown-editor.png` });
    await page.keyboard.press('Escape');

    await page.goto(`/snippets/${DEMO_ID}`);
    await page.locator('.markdown-body').first().waitFor();

    const codeHeader = page.getByTestId('snippet-header').filter({ hasText: 'app.ts' });
    await codeHeader.scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${RAW_DIR}/${theme}/preview-code.png` });

    const jsonHeader = page.getByTestId('snippet-header').filter({ hasText: 'package.json' });
    await jsonHeader.scrollIntoViewIfNeeded();
    if (await jsonHeader.locator('button:has(svg.lucide-eye)').count()) {
      await jsonHeader.locator('button:has(svg.lucide-eye)').click();
    }
    await page.waitForTimeout(700);
    await page.screenshot({ path: `${RAW_DIR}/${theme}/preview-json.png` });

    const mdHeader = page.getByTestId('snippet-header').filter({ hasText: 'README.md' });
    await mdHeader.scrollIntoViewIfNeeded();
    if ((await page.locator('.markdown-body').count()) === 0) {
      await mdHeader.locator('button:has(svg.lucide-eye)').click();
    }
    await page.locator('.markdown-body').first().waitFor();
    await page.waitForTimeout(500);
    await page.screenshot({ path: `${RAW_DIR}/${theme}/preview-markdown.png` });

    for (const [name, id] of Object.entries(SPECIAL_IDS)) {
      await page.goto(`/snippets/${id}`);
      await page.waitForSelector('text=New snippet');
      if (name === 'template') {
        await page.locator('input[placeholder="tone"]').fill('friendly');
        await page.locator('input[placeholder="topic"]').fill('how caching works');
        await page.locator('input[placeholder="audience"]').fill('junior developers');
        await page.locator('input[placeholder="format"]').fill('short bullet list');
        await page.locator('input[placeholder="length"]').fill('120');
      }
      await page.waitForTimeout(700);
      await page.screenshot({ path: `${RAW_DIR}/${theme}/snippet-${name}.png` });
    }

    await page.goto('/settings');
    await page.getByRole('tab', { name: SETTINGS_TABS[0].label }).waitFor();
    for (const { name, label } of SETTINGS_TABS) {
      await page.getByRole('tab', { name: label, exact: true }).click();
      await page.waitForSelector('.monaco-editor', { timeout: 5_000 }).catch(() => undefined);
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${RAW_DIR}/${theme}/settings-${name}.png` });
    }

    await page.goto('/new-snippet');
    await page.getByRole('tab', { name: SNIPPET_KINDS[0].label }).waitFor();
    for (const { name, label } of SNIPPET_KINDS) {
      await page.getByRole('tab', { name: label, exact: true }).click();
      if (name === 'template') {
        await page
          .locator('#template-text')
          .fill(
            [
              'Write a {{tone}} explanation of {{topic}} for {{audience}}.',
              '',
              'Format: {{format}}',
              'Length: about {{length}} words.',
            ].join('\n')
          );
        await page
          .locator('input[placeholder="choice 1, choice 2"]')
          .first()
          .fill('friendly, professional, concise');
      }
      await page.waitForTimeout(500);
      await page.screenshot({ path: `${RAW_DIR}/${theme}/kind-${name}.png` });
    }
  }

  for (const [index, slot] of SLOTS.entries()) {
    const n = index + 1;
    for (const theme of THEMES) {
      await frame(
        page,
        join(RAW_DIR, theme, `${slot}.png`),
        join(OUT_DIR, `app${n}-${theme}-${slot}.png`),
        theme
      );
    }
  }

  for (const theme of THEMES) {
    await frame(
      page,
      join(RAW_DIR, theme, 'dashboard-list.png'),
      join(OUT_DIR, `app-${theme}.png`),
      theme
    );
  }

  rmSync(RAW_DIR, { recursive: true, force: true });
});
