import { describe, expect, test } from "bun:test";
import { Hono } from "hono";
import type { Env } from "../../src/env";
import {
  MEMBER_COOKIE,
  memberIdFromCookie,
  memberToken,
} from "../../src/lib/member-session";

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

function buildCheckApp() {
  const app = new Hono();
  app.get("/check", (c) => c.json({ id: memberIdFromCookie(c, env) }));
  return app;
}

describe("member-session helpers", () => {
  test("memberToken konsisten untuk secret dan id sama, berbeda jika secret atau id berubah", () => {
    expect(memberToken("secret-1", 42)).toBe(memberToken("secret-1", 42));
    expect(memberToken("secret-1", 42)).not.toBe(memberToken("secret-1", 43));
    expect(memberToken("secret-1", 42)).not.toBe(memberToken("secret-2", 42));
  });

  test("memberIdFromCookie mengembalikan id yang benar untuk cookie valid", async () => {
    const app = buildCheckApp();
    const token = memberToken(env.adminSessionSecret, 123);
    const res = await app.request("/check", {
      headers: { cookie: `${MEMBER_COOKIE}=${token}` },
    });

    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ id: 123 });
  });

  test("memberIdFromCookie mengembalikan null jika cookie tidak ada, rusak, atau dari secret lain", async () => {
    const app = buildCheckApp();

    const noCookie = await app.request("/check");
    expect(await noCookie.json()).toEqual({ id: null });

    const badToken = await app.request("/check", {
      headers: { cookie: `${MEMBER_COOKIE}=token-palsu` },
    });
    expect(await badToken.json()).toEqual({ id: null });

    const wrongSecret = await app.request("/check", {
      headers: { cookie: `${MEMBER_COOKIE}=${memberToken("other-secret", 5)}` },
    });
    expect(await wrongSecret.json()).toEqual({ id: null });
  });
});
