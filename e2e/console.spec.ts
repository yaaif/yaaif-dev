import { expect, test, type Page } from '@playwright/test';

async function connect(page: Page, credential = 'test-secret-token') {
  await page.getByLabel('Platform URL').fill('http://127.0.0.1:4100');
  await page.getByLabel('Tenant ID', { exact: true }).fill('development');
  const credentialInput = page.getByLabel(/Credential memory only/);
  if (await credentialInput.count()) await credentialInput.fill(credential);
}

test('home, synced docs, and console deep links work together', async ({ page }) => {
  const browserErrors: string[] = [];
  page.on('pageerror', (error) => browserErrors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') browserErrors.push(message.text());
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Build beyond the prompt.' })).toBeVisible();
  await expect(page.locator('.navbar__title')).toHaveText('YAA\\F');
  await expect(page.locator('footer')).toContainText('Beezlabs US Inc. All rights reserved.');
  expect(await page.title()).toContain('YAA\\F Developers');
  const themeToggle = page.getByRole('button', { name: /Switch between dark and light mode/ });
  const themeModeBefore = await themeToggle.getAttribute('aria-label');
  await themeToggle.click();
  expect(await themeToggle.getAttribute('aria-label')).not.toBe(themeModeBefore);
  await page.getByRole('link', { name: 'Explore the docs' }).click();
  await expect(page).toHaveURL(/\/docs\/intro/);
  await expect(page.getByRole('heading', { name: 'Build with YAAIF' })).toBeVisible();
  await page.getByRole('link', { name: 'Open the API console' }).click();
  await expect(page).toHaveURL(/\/console/);
  await expect(page.getByRole('heading', { name: 'API console' })).toBeVisible();
  await page.goto('/console?request=a2a-send-message');
  await expect(page.getByRole('heading', { name: 'A2A SendMessage' })).toBeVisible();
  expect(browserErrors).toEqual([]);
});

test('sends a tenant-aware bearer request and never persists or copies the credential', async ({
  page,
}) => {
  await page.goto('/console?request=my-tenants');
  await connect(page);
  await page.getByRole('button', { name: /^Send/ }).click();
  await expect(page.getByText('200 OK', { exact: true })).toBeVisible();
  await expect(page.locator('code').filter({ hasText: 'Developer sandbox' }).last()).toBeVisible();

  const stored = await page.evaluate(() => ({
    local: JSON.stringify(localStorage),
    session: JSON.stringify(sessionStorage),
    cookies: document.cookie,
  }));
  expect(stored.local).not.toContain('test-secret-token');
  expect(stored.session).not.toContain('test-secret-token');
  expect(stored.cookies).not.toContain('test-secret-token');

  await page.getByRole('button', { name: 'Copy cURL' }).click();
  const curl = await page.evaluate(() => navigator.clipboard.readText());
  expect(curl).toContain('Authorization: Bearer $YAAIF_TOKEN');
  expect(curl).not.toContain('test-secret-token');
});

test('renders API errors and actionable blocked-CORS failures', async ({ page }) => {
  await page.goto('/console?request=my-tenants');
  await connect(page, 'wrong-token');
  await page.getByRole('button', { name: /^Send/ }).click();
  await expect(page.getByText('401 Unauthorized', { exact: true })).toBeVisible();
  await expect(page.locator('code').filter({ hasText: 'invalid_token' }).last()).toBeVisible();

  await page.goto('/console?request=platform-version');
  await page.getByLabel('Platform URL').fill('http://127.0.0.1:4100');
  await page.getByLabel('Request path or URL').fill('/blocked/api/platform-version');
  await page.getByRole('button', { name: /^Send/ }).click();
  await expect(page.getByRole('alert')).toContainText('CORS configuration');
  await expect(page.getByRole('link', { name: 'Open connection troubleshooting' })).toBeVisible();
});

test('confirms mutations and executes MCP JSON-RPC', async ({ page }) => {
  await page.goto('/console?request=mcp-initialize');
  await connect(page);
  await page.getByRole('button', { name: /^Send/ }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(page.getByRole('dialog')).toContainText('This opens an MCP session');
  await page.getByRole('button', { name: 'Run POST request' }).click();
  await expect(page.getByText('200 OK', { exact: true })).toBeVisible();
  await expect(page.locator('code').filter({ hasText: 'mock-yaaif' }).last()).toBeVisible();
  await page
    .getByRole('tab', { name: /Headers/ })
    .last()
    .click();
  await expect(page.getByText('mcp-session-id', { exact: true })).toBeVisible();
  await expect(page.getByText('mock-mcp-session', { exact: true })).toBeVisible();
});

test('resolves A2A variables and returns a task', async ({ page }) => {
  await page.goto('/console?request=a2a-get-task');
  await connect(page);
  await page.getByLabel('publicationId', { exact: true }).fill('pub-mock-001');
  await page.getByLabel('taskId', { exact: true }).fill('task-mock-001');
  await page.getByRole('button', { name: /^Send/ }).click();
  await page.getByRole('button', { name: 'Run POST request' }).click();
  await expect(page.getByText('200 OK', { exact: true })).toBeVisible();
  await expect(
    page.locator('code').filter({ hasText: 'TASK_STATE_COMPLETED' }).last(),
  ).toBeVisible();
});

test('supports mobile panes and clears session secrets and history', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/console?request=platform-version');
  await connect(page);
  await page.getByRole('tab', { name: 'Request', exact: true }).click();
  await page.getByRole('button', { name: /^Send/ }).click();
  await expect(page.getByText('200 OK', { exact: true })).toBeVisible();
  const environment = await page.getByLabel('Connection settings').boundingBox();
  const mobileTabs = await page
    .getByRole('tab', { name: 'Collections', exact: true })
    .boundingBox();
  expect(environment).not.toBeNull();
  expect(mobileTabs).not.toBeNull();
  expect(mobileTabs!.y).toBeGreaterThanOrEqual(environment!.y + environment!.height - 1);
  await expect(page.locator('footer')).toBeHidden();
  await page.getByRole('button', { name: 'Clear session' }).click();
  await expect(page.getByRole('heading', { name: 'Ready when you are' })).toBeVisible();
  const stored = await page.evaluate(
    () => JSON.stringify(localStorage) + JSON.stringify(sessionStorage),
  );
  expect(stored).not.toContain('test-secret-token');
});
