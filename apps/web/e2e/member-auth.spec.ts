import { expect, test } from '@playwright/test';

test('register member baru, logout, lalu login kembali', async ({ page }) => {
  const email = `e2e-${Date.now()}@example.com`;
  const password = 'password123';
  const name = 'Member E2E';

  // 1. Register
  await page.goto('/register');
  await expect(page.getByRole('banner').getByRole('link', { name: 'Login' })).toBeVisible();
  await page.locator('#name').fill(name);
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Daftar' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('banner').getByText(name)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Logout' })).toBeVisible();

  // 2. Logout
  await page.getByRole('button', { name: 'Logout' }).click();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Login' })).toBeVisible();

  // 3. Login kembali
  await page.goto('/login');
  await expect(page.getByRole('banner').getByRole('link', { name: 'Login' })).toBeVisible();
  await page.locator('#email').fill(email);
  await page.locator('#password').fill(password);
  await page.getByRole('button', { name: 'Login' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('banner').getByText(name)).toBeVisible();
});
