import { describe, expect, test } from "bun:test";
import { adminPasswordMatches, adminToken } from "../../src/lib/auth";

describe("auth helpers", () => {
  test("adminToken stabil untuk secret yang sama dan berbeda untuk secret lain", () => {
    const tokenA1 = adminToken("rahasia-1");
    const tokenA2 = adminToken("rahasia-1");
    const tokenB = adminToken("rahasia-2");

    expect(tokenA1).toBe(tokenA2);
    expect(tokenA1).not.toBe(tokenB);
    expect(tokenA1.length).toBeGreaterThan(0);
  });

  test("adminPasswordMatches mengembalikan true hanya jika password persis sama", () => {
    expect(adminPasswordMatches("admin123", "admin123")).toBe(true);
    expect(adminPasswordMatches("admin124", "admin123")).toBe(false);
  });

  test("adminPasswordMatches aman terhadap perbedaan panjang string", () => {
    expect(adminPasswordMatches("", "admin123")).toBe(false);
    expect(adminPasswordMatches("short", "very-long-admin-password")).toBe(false);
    expect(adminPasswordMatches("very-long-admin-password", "short")).toBe(false);
  });
});
