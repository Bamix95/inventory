import { describe, expect, it } from "vitest";
import { pool } from "../src/db/db.js";
import { createAdminUser } from "../src/services/user.service.js";
import { createAdmin, loginAs, PASSWORD } from "./helpers.js";

const setup = async () => {
  await createAdmin();
  const admin = await loginAs("admin@test.com");
  const { body } = await admin
    .post("/api/products")
    .send({ name: "Rice", sku: "RICE", price: 1000, costPrice: 700, quantity: 6 })
    .expect(201);

  const sell = (quantity: number) =>
    admin
      .post("/api/sales")
      .send({ items: [{ productId: body.product.id, quantity }] })
      .expect(201);

  return { admin, sell };
};

const staffAgent = async () => {
  const user = await createAdminUser({ name: "Ada", email: "ada@test.com", password: PASSWORD });
  await pool.query("UPDATE users SET role = 'staff' WHERE id = $1", [user.id]);
  return loginAs("ada@test.com");
};

describe("dashboard", () => {
  it("calculates revenue and profit without voided sales", async () => {
    const { admin, sell } = await setup();
    await sell(2);
    const voided = await sell(1);
    await admin.post(`/api/sales/${voided.body.sale.id}/void`).expect(200);

    const { body } = await admin.get("/api/dashboard/analytics").expect(200);

    expect(body.totals).toEqual({ revenue: "2000.00", profit: "600.00", transactions: 1 });
    expect(body.daily).toHaveLength(7);
    expect(body.daily[6].revenue).toBe("2000.00");
    expect(body.topProducts[0]).toMatchObject({ name: "Rice", units: 2 });
  });

  it("lists low stock items", async () => {
    const { admin, sell } = await setup();
    await sell(2);

    const { body } = await admin.get("/api/dashboard/overview").expect(200);

    expect(body.counts).toEqual({ products: 1, lowStock: 1 });
    expect(body.lowStock[0].quantity).toBe(4);
  });

  it("keeps business figures away from staff", async () => {
    const { sell } = await setup();
    await sell(1);
    const staff = await staffAgent();

    await staff.get("/api/dashboard/analytics").expect(403);
    const { body } = await staff.get("/api/dashboard/overview").expect(200);
    expect(body.today).toEqual({ transactions: 0, total: "0.00" });
  });
});