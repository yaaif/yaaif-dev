import { expect, test } from '@playwright/test';

test('renders synced Mermaid diagrams as responsive SVG instead of source code', async ({
  page,
}) => {
  const browserErrors: string[] = [];
  page.on('pageerror', (error) => browserErrors.push(error.message));
  await page.goto('/docs/platform/architecture-mermaid');
  const diagram = page.locator('.docusaurus-mermaid-container svg').first();
  await expect(diagram).toBeVisible({ timeout: 20_000 });
  expect(await diagram.count()).toBeGreaterThan(0);
  await expect(page.locator('pre').filter({ hasText: 'flowchart TB' })).toHaveCount(0);
  expect(await diagram.evaluate((svg) => svg.getBoundingClientRect().width)).toBeGreaterThan(200);
  expect(browserErrors).toEqual([]);
});
