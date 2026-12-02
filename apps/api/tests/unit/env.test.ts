import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { envFromProcess } from "../../src/env";

const VALID_ENV: Record<string, string> = {
  ADMIN_PASSWORD: "admin123",
  ADMIN_SESSION_SECRET: "super-secret-string",
  SHIPPING_FLAT_FEE: "15000",
  BANK_NAME: "BCA",
  BANK_ACCOUNT_NUMBER: "1234567890",
  BANK_ACCOUNT_HOLDER: "PT Maranatha",
  S3_BUCKET: "maranatha",
  S3_REGION: "ap-southeast-1",
  S3_ENDPOINT: "http://localhost:9000",
  S3_PUBLIC_BASE_URL: "http://localhost:9000/maranatha",
  S3_ACCESS_KEY_ID: "minioadmin",
  S3_SECRET_ACCESS_KEY: "minioadmin",
};

const ENV_KEYS = Object.keys(VALID_ENV);
let snapshot: Record<string, string | undefined> = {};

beforeEach(() => {
  snapshot = {};
  for (const key of ENV_KEYS) {
    snapshot[key] = process.env[key];
    process.env[key] = VALID_ENV[key];
  }
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (snapshot[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = snapshot[key];
    }
  }
});

describe("envFromProcess", () => {
  test("mengembalikan objek Env valid jika semua variabel lengkap", () => {
    expect(envFromProcess()).toEqual({
      adminPassword: "admin123",
      adminSessionSecret: "super-secret-string",
      shippingFlatFee: 15000,
      bankName: "BCA",
      bankAccountNumber: "1234567890",
      bankAccountHolder: "PT Maranatha",
      s3Bucket: "maranatha",
      s3Region: "ap-southeast-1",
      s3Endpoint: "http://localhost:9000",
      s3PublicBaseUrl: "http://localhost:9000/maranatha",
      awsAccessKeyId: "minioadmin",
      awsSecretAccessKey: "minioadmin",
    });
  });

  test("menggunakan nilai default untuk variabel opsional", () => {
    delete process.env.SHIPPING_FLAT_FEE;
    delete process.env.S3_REGION;
    delete process.env.S3_ENDPOINT;

    const env = envFromProcess();
    expect(env.shippingFlatFee).toBe(0);
    expect(env.s3Region).toBe("us-east-1");
    expect(env.s3Endpoint).toBeUndefined();
  });

  test("melempar error env <KEY> is required jika salah satu variabel wajib hilang", () => {
    const requiredKeys = [
      "ADMIN_PASSWORD",
      "ADMIN_SESSION_SECRET",
      "BANK_NAME",
      "BANK_ACCOUNT_NUMBER",
      "BANK_ACCOUNT_HOLDER",
      "S3_BUCKET",
      "S3_PUBLIC_BASE_URL",
      "S3_ACCESS_KEY_ID",
      "S3_SECRET_ACCESS_KEY",
    ] as const;

    for (const key of requiredKeys) {
      for (const k of ENV_KEYS) process.env[k] = VALID_ENV[k];
      delete process.env[key];
      expect(() => envFromProcess()).toThrow(`env ${key} is required`);
    }
  });
});
