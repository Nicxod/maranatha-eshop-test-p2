import { expect, test } from '@playwright/test';

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? 'admin123';

test('checkout order ke halaman pending lalu admin approve menjadi paid', async ({ page }) => {
  // 1. Tambah produk ke cart
  await page.goto('/products');
  await expect(page.getByRole('link', { name: 'Login' })).toBeVisible();
  await page.getByRole('link', { name: /Kaos Katun Maranatha/ }).click();
  await expect(page).toHaveURL(/\/products\/\d+$/);
  await page.getByRole('button', { name: 'Tambah ke Cart' }).click();
  await expect(page.getByTestId('cart-badge')).toHaveText('1');

  // 2. Checkout order
  await page.goto('/checkout');
  await expect(page.locator('#name')).toBeVisible();
  await page.locator('#name').fill('Budi E2E');
  await page.locator('#email').fill('budi.e2e@example.com');
  await page.locator('#phone').fill('081234567890');
  await page.locator('#address').fill('Jl. Surya Sumantri No. 65, Bandung');
  await page.getByRole('button', { name: 'Buat Pesanan' }).click();

  await expect(page).toHaveURL(/\/order\/ORD-[A-Z0-9]+$/);
  const orderUrl = page.url();
  const orderCode = orderUrl.split('/').pop()!;

  await expect(page.getByText('Menunggu Pembayaran')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Instruksi Pembayaran' })).toBeVisible();

  // 3. Login admin & approve order tersebut
  await page.goto('/admin');
  await page.locator('#password').fill(ADMIN_PASSWORD);
  await page.getByRole('button', { name: 'Masuk' }).click();

  const orderRow = page.locator('div.p-4', { hasText: orderCode });
  await expect(orderRow).toBeVisible();
  await orderRow.getByRole('button', { name: 'Approve' }).click();
  await expect(orderRow).toBeHidden();

  // 4. Halaman order menampilkan status paid (Sudah Dibayar)
  await page.goto(orderUrl);
  await expect(page.getByText('Sudah Dibayar')).toBeVisible();
});
