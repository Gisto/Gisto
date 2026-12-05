import { test, expect } from '@playwright/test';

import {
  loginWithLocal,
  createSnippet,
  deleteSnippet,
  navigateToDashboard,
  navigateToNewSnippet,
} from './test-utils';

test.describe('Snippet CRUD', () => {
  test('can create, view and delete a private snippet', async ({ page }) => {
    await loginWithLocal(page);

    await createSnippet(page, {
      description: 'E2E private test #e2e-tag',
      filename: 'hello.js',
      content: 'console.log("Hello World");',
      isPrivate: true,
    });

    await page.reload();

    await expect(page.getByRole('heading', { name: 'E2E private test' })).toBeVisible();
    await expect(page.getByText('console.log("Hello World");')).toBeVisible();

    await deleteSnippet(page, 'E2E private test');

    await navigateToDashboard(page);

    await expect(page.getByText('E2E private test')).not.toBeVisible();
  });

  test('markdown preview with long content stays at normal width and scrolls sideways', async ({
    page,
  }) => {
    await loginWithLocal(page);

    await navigateToNewSnippet(page);

    await page.fill('textarea[id="description"]', 'E2E markdown width #e2e-tag');
    await page.fill('input[id="file"]', 'README.md');
    await page.click('.monaco-editor');
    await page.keyboard.insertText(
      `# Title\n\n${'A'.repeat(400)}\n\n\`\`\`js\n${'C'.repeat(3000)}\n\`\`\``
    );
    await page.click('button:has-text("Create")');
    await expect(page.locator('.markdown-body')).toBeVisible();

    const metrics = await page.evaluate(() => {
      const mdb = document.querySelector('.markdown-body') as HTMLElement | null;
      let fileEl = null as HTMLElement | null;
      document.querySelectorAll('div').forEach((el) => {
        if (el.querySelector('.markdown-body')) {
          fileEl = el.closest('[class*="bg-background"]') as HTMLElement | null;
        }
      });
      const pre = mdb?.querySelector('pre') as HTMLElement | null;
      const snippetRoot = document.querySelector('[data-testid="snippet"]') as HTMLElement | null;
      return {
        innerWidth: window.innerWidth,
        snippetRootWidth: snippetRoot
          ? Math.round(snippetRoot.getBoundingClientRect().width)
          : null,
        fileElWidth: fileEl ? Math.round(fileEl.getBoundingClientRect().width) : null,
        mdbWidth: mdb ? Math.round(mdb.getBoundingClientRect().width) : null,
        preScrollWidth: pre ? pre.scrollWidth : null,
        preClientWidth: pre ? pre.clientWidth : null,
      };
    });

    expect(metrics.fileElWidth).not.toBeNull();
    expect(metrics.snippetRootWidth).not.toBeNull();
    expect(metrics.snippetRootWidth).toBeLessThan(metrics.innerWidth);
    expect(metrics.fileElWidth).toBeLessThanOrEqual(metrics.snippetRootWidth!);
    expect(metrics.mdbWidth).toBeLessThanOrEqual(metrics.snippetRootWidth!);
    expect(metrics.preScrollWidth).toBeGreaterThan(metrics.preClientWidth!);

    await deleteSnippet(page, 'E2E markdown width', 'README.md');
  });
});

test('can create a template snippet and fill placeholders', async ({ page }) => {
  await loginWithLocal(page);
  await navigateToNewSnippet(page);

  await page.fill('textarea[id="description"]', 'E2E template #e2e-tag');
  await page.getByRole('tab', { name: 'Template', exact: true }).click();
  await page.getByTestId('template-text').fill('Hi {{name}}, welcome to {{product}}!');
  await page.getByTestId('template-option-product').fill('Gisto, Gisto Pro');
  await page.click('button:has-text("Create")');

  await page.getByTestId('template-view').waitFor();
  await expect(page.getByTestId('template-unfilled')).toContainText('2');
  await expect(page.locator('datalist option')).toHaveCount(2);

  await page.getByTestId('template-field-name').fill('Sam');
  await page.getByTestId('template-field-product').fill('Gisto Pro');

  await expect(page.getByTestId('template-unfilled')).toHaveCount(0);
  await expect(page.getByTestId('template-result')).toHaveText('Hi Sam, welcome to Gisto Pro!');

  await page.getByRole('button', { name: 'More' }).click();
  page.once('dialog', (dialog) => dialog.accept());
  await page.getByTestId('delete-snippet').click();
  await expect(page).toHaveURL(/\/$/);
});
