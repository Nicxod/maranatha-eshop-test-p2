import { expect, test } from '@playwright/test';

test('tambah ke cart memperbarui badge dan qty tersimpan setelah reload', async ({ page }) => {
  await page.goto('/products');
  await expect(page.getByRole('link', { name: 'Login' })).toBeVisible();
  await page.getByRole('link', { name: /Kaos Katun Maranatha/ }).click();
  await expect(page).toHaveURL(/\/products\/\d+$/);

  await page.getByRole('button', { name: 'Tambah ke Cart' }).click();
  await expect(page.getByTestId('cart-badge')).toHaveText('1');

  await page.reload();
  await expect(page.getByTestId('cart-badge')).toHaveText('1');
});
