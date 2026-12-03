# Panduan Pengujian (Testing)

Dokumen ini menjelaskan peta pengujian, cara menjalankan test, cara menulis test baru, kontrak error API, dan pemecahan masalah pada proyek **Maranatha**.

---

## 1. Peta Test

Suite pengujian di repositori ini terdiri dari **unit test** (`apps/api/tests/unit/`, 6 file / 16 test), **integration test API** (`apps/api/tests/`, 7 file / 47 test), **E2E test web Playwright** (`apps/web/e2e/`, 4 file / 4 test), serta skrip smoke E2E (`scripts/smoke.sh`).

### Unit Test (`apps/api/tests/unit/`)

| File | Yang Diuji | Jenis | Kebutuhan |
|---|---|---|---|
| `apps/api/tests/unit/order-code.test.ts` | `generateOrderCode()`: format `ORD-` + 8 karakter alfabet tanpa `I/O/0/1` pada 1.000 sampel | Unit | Tanpa DB & tanpa jaringan |
| `apps/api/tests/unit/auth.test.ts` | `adminToken()` & `adminPasswordMatches()` (termasuk panjang password berbeda) | Unit | Tanpa DB & tanpa jaringan |
| `apps/api/tests/unit/member-session.test.ts` | `memberToken()` & `memberIdFromCookie()` (cookie valid, kosong, rusak, secret berbeda) | Unit | Tanpa DB & tanpa jaringan |
| `apps/api/tests/unit/s3.test.ts` | `createS3Presigner()`: penolakan `INVALID_CONTENT_TYPE` dan key `products/<uuid>-<nama>` | Unit | Tanpa DB & tanpa jaringan |
| `apps/api/tests/unit/env.test.ts` | `envFromProcess()`: env lengkap, default opsional, dan error `env <KEY> is required` | Unit | Tanpa DB & tanpa jaringan |
| `apps/api/tests/unit/shared-schema.test.ts` | `createOrderSchema` (`shared`): email invalid, `qty` 1–99, `shippingAddress >= 10`, stripping field harga client | Unit | Tanpa DB & tanpa jaringan |

### Integration Test API (`apps/api/tests/`)

| File | Yang Diuji | Jenis | Kebutuhan |
|---|---|---|---|
| `apps/api/tests/db.test.ts` | Skema tabel, 8 produk seed, idempotensi `seed()`, keunikan `orders.code`, verifikasi password member demo | Integration | MySQL `:3308` (`mysql-test`) |
| `apps/api/tests/products.test.ts` | `GET /health`, `GET /api/products` (hanya aktif), `GET /api/products/:id` (detail & 404 untuk tidak ada/inaktif) | Integration | MySQL `:3308` (`mysql-test`) |
| `apps/api/tests/member-auth.test.ts` | `POST /api/auth/register` (201, `EMAIL_TAKEN` 409, password pendek 400), `login`, `me`, `logout` | Integration | MySQL `:3308` (`mysql-test`) |
| `apps/api/tests/orders.test.ts` | `POST /api/orders` (kalkulasi total di server, snapshot item, member vs guest `null`, retry `ER_DUP_ENTRY`, batas `qty` 99/100 & `productId`, `PRODUCT_UNAVAILABLE`, `OUT_OF_STOCK`, `VALIDATION`), `GET /api/orders/:code` (ISO string `createdAt`/`paidAt`, tanpa PII) | Integration | MySQL `:3308` (`mysql-test`) |
| `apps/api/tests/admin-auth.test.ts` | `POST /api/admin/login` (cookie `HttpOnly` `SameSite=Lax`, `WRONG_PASSWORD`), `GET /api/admin/me` (guard secret), `POST /api/admin/logout` | Integration | MySQL `:3308` (`mysql-test`) |
| `apps/api/tests/admin-orders.test.ts` | Auth guard `/api/admin/orders*`, `approve` (`pending` → `paid`, kurangi stok, `INVALID_STATE`, `OUT_OF_STOCK`), `cancel`, filter status & PII admin | Integration | MySQL `:3308` (`mysql-test`) |
| `apps/api/tests/admin-products.test.ts` | Auth guard `/api/admin/products*`, CRUD produk admin (`create`, `patch` tampil di publik dengan nilai baru, arsip hilang dari publik), `POST /api/admin/uploads/presign` | Integration | MySQL `:3308` (`mysql-test`), tidak butuh jaringan MinIO aktif |

### E2E Test Web & Smoke (`apps/web/e2e/` & `scripts/`)

| File | Yang Diuji | Jenis | Kebutuhan |
|---|---|---|---|
| `apps/web/e2e/storefront.spec.ts` | Halaman `/` & `/products` merender kartu produk SSR | E2E (Playwright) | API `:8787`, Web `:5173`, MySQL `:3306` |
| `apps/web/e2e/cart.spec.ts` | Tambah produk ke cart → badge cart bertambah → qty tersimpan setelah reload (`localStorage`) | E2E (Playwright) | API `:8787`, Web `:5173`, MySQL `:3306` |
| `apps/web/e2e/checkout-admin.spec.ts` | Checkout order → `/order/:code` (`Menunggu Pembayaran`) → admin login & approve → `Sudah Dibayar` | E2E (Playwright) | API `:8787`, Web `:5173`, MySQL `:3306` |
| `apps/web/e2e/member-auth.spec.ts` | Register member baru → logout → login kembali | E2E (Playwright) | API `:8787`, Web `:5173`, MySQL `:3306` |
| `scripts/smoke.sh` | Smoke E2E via `curl` + `python3`: buat order lewat web proxy → admin approve → cek status `paid` | E2E (CLI) | API `:8787`, Web `:5173`, MySQL `:3306` ter-seed |

---

## 2. Cara Menjalankan Test

### Prasyarat Database Test

Integration test API memakai database MySQL terpisah di port **`3308`** agar tidak mengganggu database development di port `3306`.

```bash
# Nyalakan container mysql-test (port 3308)
docker compose up -d mysql-test
```

Variabel lingkungan yang relevan di `.env.example`:
- `DATABASE_URL_TEST=mysql://root:root@localhost:3308/maranatha_test`
- Catatan implementasi aktual: `apps/api/tests/setup.ts` saat ini mendefinisikan `TEST_URL = "mysql://root:root@localhost:3308/maranatha_test"` secara langsung (`process.env.DATABASE_URL = TEST_URL`) dan menjalankan migrasi dari folder relatif `./drizzle`.

### Menjalankan Integration & Unit Test API (`bun:test`)

Selalu jalankan dari direktori **`apps/api`** (bukan dari root) agar path migrasi `./drizzle` ditemukan:

```bash
# Masuk ke direktori API dan jalankan seluruh test
cd apps/api
bun test

# Menjalankan satu file test tertentu (filter nama file)
bun test tests/orders.test.ts
bun test tests/admin-auth.test.ts

# Menjalankan hanya unit test (tanpa butuh Docker/MySQL)
bun test tests/unit
```

### Menjalankan Typecheck (`tsc` + `svelte-check`)

```bash
# Dari root repo (menjalankan typecheck API dan svelte-check Web)
bun run typecheck

# Atau per workspace (perhatikan: --filter harus sebelum nama script)
bun run --filter api typecheck
bun run --filter web check
```

### Menjalankan E2E Test Web (Playwright)

Pastikan MySQL dev (`mysql` `:3306`) sudah menyala, dimigrasi, dan di-seed (`docker compose up -d --wait mysql && bun run db:migrate && bun run db:seed`). `apps/web/playwright.config.ts` akan menyalakan API & Web secara otomatis jika belum berjalan:

```bash
cd apps/web
bunx playwright test

# Menjalankan satu file spec tertentu
bunx playwright test e2e/checkout-admin.spec.ts
```

### Menjalankan Smoke Test (`scripts/smoke.sh`)

Membutuhkan server API (`:8787`), Web (`:5173`), MySQL (`:3306` sudah migrate & seed), `curl`, dan `python3`:

```bash
./scripts/smoke.sh http://localhost:5173
```

---

## 3. Konvensi Penamaan & Struktur

| Pola Path | Jenis Test | Aturan |
|---|---|---|
| `apps/api/tests/unit/*.test.ts` | Unit Test API & `shared` | Satu file per modul (mis. `order-code.test.ts`, `auth.test.ts`). **Dilarang** mengakses database atau jaringan, dan **jangan** mengimpor `src/index.ts` (karena memicu koneksi DB dan validasi env startup). |
| `apps/api/tests/*.test.ts` | Integration Test API | Menggunakan `bun:test` terhadap `mysql-test` (`:3308`) lewat `setupTestDb()`, `resetToSeed()`, `teardownTestDb()`, serta `buildApp(...)` + `app.request(...)`. |
| `apps/web/e2e/*.spec.ts` | E2E Test Web | Menggunakan Playwright (`@playwright/test`) dengan konfigurasi di `apps/web/playwright.config.ts`. Uji perilaku dari sisi pengguna (klik, isi form, navigasi), bukan state internal komponen. |

---

## 4. Cara Menulis Test Baru

### A. Integration Test API (`buildApp` + `app.request` + Token Forging)

Pola standar di repo ini tidak menjalankan server HTTP atau melakukan login ulang di setiap test. Gunakan `buildApp({ pool, env, uploads })` dan `app.request(...)`, serta buat cookie admin/member langsung menggunakan `adminToken` / `memberToken`.

Contoh berdasarkan `apps/api/tests/admin-auth.test.ts`:

```ts
import { describe, test, expect, beforeAll, afterAll } from "bun:test";
import { setupTestDb, getTestPool, teardownTestDb, resetToSeed } from "./setup";
import { buildApp } from "../src/app";
import { adminToken, ADMIN_COOKIE } from "../src/lib/auth";
import type { Env } from "../src/env";

let pool: ReturnType<typeof getTestPool>;

beforeAll(async () => {
  await setupTestDb();
  pool = getTestPool();
});

afterAll(async () => {
  await teardownTestDb();
});

const env: Env = {
  adminPassword: "secret-admin",
  adminSessionSecret: "test-secret",
  shippingFlatFee: 15000,
  bankName: "BCA",
  bankAccountNumber: "1234567890",
  bankAccountHolder: "PT Test",
  s3Bucket: "maranatha",
  s3Region: "us-east-1",
  s3PublicBaseUrl: "http://localhost:9000/maranatha",
  awsAccessKeyId: "test",
  awsSecretAccessKey: "test",
};

describe("contoh endpoint admin", () => {
  test("mengakses endpoint admin dengan forged cookie", async () => {
    await resetToSeed(); // gunakan jika test bergantung pada state awal tabel
    const app = buildApp({ pool, env });

    const res = await app.request("/api/admin/me", {
      headers: {
        cookie: `${ADMIN_COOKIE}=${adminToken(env.adminSessionSecret)}`,
      },
    });

    expect(res.status).toBe(200);
    const body = (await res.json()) as { role: string };
    expect(body.role).toBe("admin");
  });
});
```

Catatan penting:
- Untuk menguji endpoint yang membutuhkan sesi pembeli, gunakan `memberToken(env.adminSessionSecret, memberId)` dan `MEMBER_COOKIE` dari `../src/lib/member-session` (lihat `apps/api/tests/member-auth.test.ts` dan `apps/api/tests/orders.test.ts`).
- Panggil `resetToSeed()` sebelum test yang menghitung jumlah baris seed atau butuh data bersih. Hindari memanggil `resetToSeed()` terlalu sering di setiap `test()` jika tidak perlu agar suite tetap cepat (`< 30 detik`).

### B. E2E Test Web (Playwright di `apps/web/e2e/`)

Saat menambahkan test di `apps/web/e2e/*.spec.ts`, gunakan selector berbasis peran/teks yang dilihat pengguna. Pada mode dev Vite, tunggu hingga header terhidrasi (misalnya link `Login` di `banner` muncul) sebelum melakukan klik atau submit form agar aksi tidak terpicu sebelum event handler Svelte aktif:

```ts
import { test, expect } from "@playwright/test";

test("halaman produk menampilkan katalog", async ({ page }) => {
  await page.goto("/products");
  await expect(page.getByRole("heading", { name: "Kaos Katun Maranatha" })).toBeVisible();
});
```

---

## 5. Kontrak Error API

Semua error dari API selalu berbentuk JSON `{ "error": "CODE" }` (dengan pengecualian `OUT_OF_STOCK` saat checkout yang menyertakan daftar stok tersedia). Test harus memverifikasi kode string persis seperti di bawah ini:

| Kode Error | HTTP Status | Muncul di Endpoint / Modul | Keterangan |
|---|---|---|---|
| `VALIDATION` | `400` | `POST /api/orders`, `POST /api/auth/register`, `POST /api/auth/login`, `POST/PATCH /api/admin/products*`, `POST /api/admin/uploads/presign` | Payload JSON tidak valid atau gagal validasi Zod |
| `PRODUCT_UNAVAILABLE` | `400` | `POST /api/orders` | `productId` tidak ditemukan atau `isActive === false` |
| `INVALID_CONTENT_TYPE` | `400` | `POST /api/admin/uploads/presign` (`src/lib/s3.ts`) | Content-type bukan `image/jpeg`, `image/png`, atau `image/webp` |
| `UNAUTHORIZED` | `401` | Middleware `requireAdmin` (`/api/admin/*`), `GET /api/auth/me` | Cookie sesi admin/member tidak ada atau signature tidak cocok |
| `WRONG_PASSWORD` | `401` | `POST /api/admin/login` | Password admin salah |
| `WRONG_CREDENTIALS` | `401` | `POST /api/auth/login` | Email atau password member salah |
| `NOT_FOUND` | `404` | `GET /api/products/:id`, `GET /api/orders/:code`, `GET/POST /api/admin/orders/:id*`, `PATCH /api/admin/products/:id` | Resource dengan ID/kode tersebut tidak ditemukan |
| `EMAIL_TAKEN` | `409` | `POST /api/auth/register` | Email sudah terdaftar pada tabel `members` |
| `OUT_OF_STOCK` | `409` | `POST /api/orders` (body: `{ error: "OUT_OF_STOCK", items: [{ productId, available }] }`) & `POST /api/admin/orders/:id/approve` (body: `{ error: "OUT_OF_STOCK" }`) | Stok produk tidak mencukupi jumlah pesanan |
| `INVALID_STATE` | `409` | `POST /api/admin/orders/:id/approve`, `POST /api/admin/orders/:id/cancel` | Order bukan berstatus `pending` (mis. sudah `paid` atau `cancelled`) |
| `INTERNAL` | `500` | `POST /api/orders` | Gagal membuat order setelah 3 kali percobaan retry kode unik |

---

## 6. Pemecahan Masalah Umum

- **`Error: Can't find meta/_journal.json` atau folder migrasi `./drizzle` tidak ditemukan**
  - **Penyebab:** Menjalankan `bun run test` dari root repo. Fungsi `runMigrations()` di `apps/api/src/db/migrate.ts` memakai path relatif `./drizzle`.
  - **Solusi:** Masuk ke folder `apps/api` terlebih dahulu (`cd apps/api && bun test`).

- **`ECONNREFUSED` saat menjalankan `bun test`**
  - **Penyebab:** Container `mysql-test` belum menyala atau Docker Desktop belum berjalan.
  - **Solusi:** Pastikan Docker aktif, lalu jalankan `docker compose up -d --wait mysql-test`. Cek status dengan `docker compose ps`.

- **`ER_ACCESS_DENIED_ERROR` saat koneksi ke MySQL**
  - **Penyebab:** Password/user MySQL di port `3308` atau `3306` tidak sesuai (`root` / `root`), atau ada service MySQL lokal lain yang memakai port tersebut.
  - **Solusi:** Pastikan container `mysql-test` dari `docker-compose.yml` yang mendengarkan di port `3308` (bukan MySQL lokal lain), atau reset container test dengan `docker compose rm -sf mysql-test && docker compose up -d mysql-test`.

- **Port `3308` bentrok (`Bind for 0.0.0.0:3308 failed`)**
  - **Penyebab:** Ada container atau proses lain yang sudah memakai port `3308`.
  - **Solusi:** Hentikan proses/container yang memakai port `3308`, lalu jalankan ulang `docker compose up -d mysql-test`.

- **Test flaky atau gagal di `db.test.ts` (`Expected: 8, Received: 10`)**
  - **Penyebab:** Test file lain (seperti `admin-products.test.ts`) menambah data ke tabel `products`. `db.test.ts` kini memanggil `await resetToSeed()` sebelum assertion agar selalu terisolasi.
  - **Solusi:** Pastikan test baru yang mengandalkan jumlah data awal juga memanggil `await resetToSeed()` sebelum assertion.

- **Kendala khusus Windows pada `bun run dev` & Playwright `webServer`**
  - Saat menjalankan `bun run dev` dari root secara langsung, `apps/api` berjalan dari `cwd` `apps/api` sehingga tidak otomatis membaca `.env` dari root repo (`DATABASE_URL is required`). Muat variabel `.env` ke environment shell lebih dulu (untuk Playwright, `apps/web/playwright.config.ts` sudah memuat `../../.env` otomatis ke `webServer.env` dan mengecek port `8787`/`5173` langsung agar tidak terganggu `http_proxy` lokal).
