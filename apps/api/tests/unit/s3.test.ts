import { describe, expect, test } from "bun:test";
import type { Env } from "../../src/env";
import { createS3Presigner } from "../../src/lib/s3";

const env: Env = {
  adminPassword: "secret-admin",
  adminSessionSecret: "test-secret",
  shippingFlatFee: 15000,
  bankName: "BCA",
  bankAccountNumber: "1234567890",
  bankAccountHolder: "PT Test",
  s3Bucket: "maranatha",
  s3Region: "us-east-1",
  s3Endpoint: "http://localhost:9000",
  s3PublicBaseUrl: "http://localhost:9000/maranatha",
  awsAccessKeyId: "minioadmin",
  awsSecretAccessKey: "minioadmin",
};

describe("createS3Presigner", () => {
  test("menolak content-type selain gambar yang diizinkan dengan INVALID_CONTENT_TYPE", async () => {
    const presigner = createS3Presigner(env);

    for (const contentType of ["text/html", "application/pdf", "image/svg+xml", "image/gif"]) {
      await expect(
        presigner.createPresignedUpload({ filename: "file.txt", contentType })
      ).rejects.toThrow("INVALID_CONTENT_TYPE");
    }
  });

  test("menghasilkan key berbentuk products/<uuid>-<nama> untuk tipe gambar valid", async () => {
    const presigner = createS3Presigner(env);
    const result = await presigner.createPresignedUpload({
      filename: "kaos-hitam.png",
      contentType: "image/png",
    });

    const keyPattern = /^products\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-kaos-hitam\.png$/;
    expect(result.fields.key).toMatch(keyPattern);
    expect(result.publicUrl).toBe(`${env.s3PublicBaseUrl}/${result.fields.key}`);
    expect(result.uploadUrl).toContain(env.s3Bucket);
  });
});
