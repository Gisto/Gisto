import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

import { test, type Page } from '@playwright/test';

import { loginWithLocal } from './test-utils';

const OUT_DIR = 'e2e/screenshots';
const RAW_DIR = join(OUT_DIR, '.raw');
const MOCK_COUNT = 60;
const DEMO_ID = 'local_screenshot_demo';
const THEMES = ['light', 'dark'] as const;

const SLOTS = [
  'dashboard-list',
  'dashboard-tags',
  'dashboard-languages',
  'snippet',
  'new-snippet',
  'edit-snippet',
  'about',
  'settings-appearance',
  'settings-snippets',
  'settings-editor',
  'settings-fonts',
  'settings-ai',
  'kind-snippet',
  'kind-todo',
  'kind-kanban',
  'kind-doc',
  'kind-flashcards',
  'login',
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
];

async function setTheme(page: Page, theme: string) {
  await page.evaluate((theme) => {
    const key = 'gisto-app-settings';
    const settings = JSON.parse(localStorage.getItem(key) || '{}');
    settings.theme = theme;
    localStorage.setItem(key, JSON.stringify(settings));
  }, theme);
}

function seedDemoSnippet(page: Page): Promise<void> {
  const now = new Date().toISOString();
  const file = (filename: string, content: string, language: string) => ({
    filename,
    content,
    language,
    encoding: 'text',
    raw_url: '',
    size: content.length,
    truncated: false,
    type: 'file',
  });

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
        'typescript'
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
        'typescript'
      ),
      'package.json': file(
        'package.json',
        JSON.stringify(
          {
            name: 'user-search',
            version: '1.0.0',
            type: 'module',
            scripts: { dev: 'vite', build: 'tsc && vite build' },
            dependencies: { react: '^19.0.0', 'react-dom': '^19.0.0' },
          },
          null,
          2
        ),
        'json'
      ),
      'README.md': file(
        'README.md',
        [
          '# User search',
          '',
          'Small helper for debounced user search.',
          '',
          '- `searchUsers(query)` — fetch users from the API',
          '- `debouncedSearch` — debounced wrapper (300ms)',
        ].join('\n'),
        'markdown'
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

async function frame(page: Page, rawPath: string, outPath: string, theme: 'light' | 'dark') {
  const b64 = readFileSync(rawPath).toString('base64');
  const dark = theme === 'dark';
  const barBg = dark ? 'hsl(240 7% 6%)' : 'hsl(240 20% 99%)';
  const border = dark ? '#2f2f35' : '#dcdce0';

  await page.setContent(
    `<!doctype html><html><head><style>
      *{margin:0;box-sizing:border-box}
      #frame{width:1440px;border-radius:10px;overflow:hidden;border:1px solid ${border};background:${barBg}}
      .bar{height:40px;display:flex;align-items:center;padding:0 14px;background:${barBg}}
      .dots{display:flex;gap:8px}
      .dots i{width:12px;height:12px;border-radius:50%;display:block}
      img{display:block;width:1440px}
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

test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });

test('capture all pages in light and dark', async ({ page }) => {
  test.setTimeout(600_000);
  mkdirSync(OUT_DIR, { recursive: true });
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

    for (const { name, path } of simplePages) {
      await page.goto(path);
      await page.waitForSelector('text=New snippet');
      await page.waitForSelector('.monaco-editor', { timeout: 10_000 }).catch(() => undefined);
      await page.waitForTimeout(1000);
      await page.screenshot({ path: `${RAW_DIR}/${theme}/${name}.png` });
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
