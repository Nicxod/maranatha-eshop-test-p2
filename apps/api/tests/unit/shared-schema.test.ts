import { describe, expect, test } from "bun:test";
import { createOrderSchema } from "shared";

const basePayload = {
  customerName: "Budi Santoso",
  customerEmail: "budi@example.com",
  customerPhone: "08123456789",
  shippingAddress: "Jl. Surya Sumantri No. 65, Bandung",
  items: [{ productId: 1, qty: 2 }],
};

describe("createOrderSchema (shared)", () => {
  test("menerima payload valid dan men-strip field harga dari client", () => {
    const payloadWithClientPrices = {
      ...basePayload,
      subtotal: 1,
      shippingFee: 0,
      total: 1,
      items: [{ productId: 1, qty: 2, unitPrice: 1, lineTotal: 2 }],
    };

    const parsed = createOrderSchema.safeParse(payloadWithClientPrices);
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual(basePayload);
      expect("subtotal" in parsed.data).toBe(false);
      expect("total" in parsed.data).toBe(false);
      expect("unitPrice" in (parsed.data.items[0] ?? {})).toBe(false);
    }
  });

  test("menolak email yang tidak valid", () => {
    const parsed = createOrderSchema.safeParse({
      ...basePayload,
      customerEmail: "bukan-email",
    });
    expect(parsed.success).toBe(false);
  });

  test("menolak qty lebih dari 99 atau kurang dari 1", () => {
    expect(
      createOrderSchema.safeParse({
        ...basePayload,
        items: [{ productId: 1, qty: 100 }],
      }).success
    ).toBe(false);

    expect(
      createOrderSchema.safeParse({
        ...basePayload,
        items: [{ productId: 1, qty: 0 }],
      }).success
    ).toBe(false);

    expect(
      createOrderSchema.safeParse({
        ...basePayload,
        items: [{ productId: 1, qty: 99 }],
      }).success
    ).toBe(true);
  });

  test("menolak shippingAddress kurang dari 10 karakter", () => {
    const parsed = createOrderSchema.safeParse({
      ...basePayload,
      shippingAddress: "Jl Pendek",
    });
    expect(parsed.success).toBe(false);
  });
});
