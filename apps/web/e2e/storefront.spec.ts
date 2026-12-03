import { expect, test } from '@playwright/test';

test('home dan halaman produk menampilkan kartu produk (SSR)', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Maranatha', exact: true })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Kaos Katun Maranatha' })).toBeVisible();

  await page.getByRole('link', { name: 'Lihat Produk' }).click();
  await expect(page).toHaveURL(/\/products$/);
  await expect(page.getByRole('heading', { name: 'Semua Produk' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Kaos Katun Maranatha' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Kemeja Flanel' })).toBeVisible();
});
