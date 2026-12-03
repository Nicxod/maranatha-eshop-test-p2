import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from '@playwright/test';

const here = dirname(fileURLToPath(import.meta.url));

function loadRootEnv(): Record<string, string> {
  const envPath = resolve(here, '../../.env');
  const out: Record<string, string> = {};
  if (existsSync(envPath)) {
    for (const line of readFileSync(envPath, 'utf8').split(/\r?\n/)) {
      const match = line.match(/^\s*([^#=\s]+)\s*=\s*(.*)\s*$/);
      if (match?.[1]) {
        out[match[1]] = match[2] ?? '';
      }
    }
  }
  return out;
}

const rootEnv = loadRootEnv();
const serverEnv: Record<string, string> = { ...rootEnv };
for (const [k, v] of Object.entries(process.env)) {
  if (v !== undefined) serverEnv[k] = v;
}

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: [
    {
      command: 'bun run --filter api dev',
      cwd: '../..',
      port: 8787,
      env: serverEnv,
      reuseExistingServer: !process.env.CI,
      stdout: 'pipe',
      stderr: 'pipe',
      timeout: 60_000,
    },
    {
      command: 'bun run --filter web dev',
      cwd: '../..',
      port: 5173,
      env: serverEnv,
      reuseExistingServer: !process.env.CI,
      stdout: 'pipe',
      stderr: 'pipe',
      timeout: 60_000,
    },
  ],
});
