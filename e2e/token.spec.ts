import { expect, test } from '@playwright/test';

test('signs in with public OIDC + PKCE and uses the token without persisting it', async ({
  page,
}) => {
  await page.goto('/console?request=my-tenants');
  await page.getByLabel('Platform URL').fill('http://127.0.0.1:4100');
  await page.getByLabel('Tenant ID', { exact: true }).fill('development');
  await page.getByRole('button', { name: 'Get token', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Sign in with YAAIF' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByLabel('Public client ID')).toHaveValue('yaaif-dev-console');
  await expect(dialog.getByLabel('Client secret', { exact: true })).toHaveCount(0);
  await expect(dialog).toContainText('Authorization Code + PKCE S256');

  const popupPromise = page.waitForEvent('popup');
  await dialog.getByRole('button', { name: 'Continue to Keycloak' }).click();
  const popup = await popupPromise;
  await expect(dialog).toBeHidden();
  expect(popup.isClosed()).toBe(true);
  await expect(page.getByLabel(/Credential OIDC/)).toHaveValue('test-secret-token');
  await expect(page.getByText('OIDC · 60m left')).toBeVisible();

  await page.getByRole('button', { name: /^Send/ }).click();
  await expect(page.getByText('200 OK', { exact: true })).toBeVisible();
  await expect(page.locator('code').filter({ hasText: 'Developer sandbox' }).last()).toBeVisible();
  const stored = await page.evaluate(() => ({
    local: JSON.stringify(localStorage),
    session: JSON.stringify(sessionStorage),
    cookies: document.cookie,
    url: window.location.href,
  }));
  for (const value of Object.values(stored)) {
    expect(value).not.toContain('test-secret-token');
    expect(value).not.toContain('code_verifier');
  }
});
