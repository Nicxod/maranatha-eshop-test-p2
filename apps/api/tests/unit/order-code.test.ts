import { describe, expect, test } from "bun:test";
import { generateOrderCode } from "../../src/lib/order-code";

describe("generateOrderCode", () => {
  test("menghasilkan kode dengan format dan karakter yang diizinkan", () => {
    const pattern = /^ORD-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{8}$/;

    for (let i = 0; i < 1_000; i++) {
      expect(generateOrderCode()).toMatch(pattern);
    }
  });
});