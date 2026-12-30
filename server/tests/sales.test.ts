import { describe, expect, it } from "vitest";
import { pool } from "../src/db/db.js";
import { createAdminUser } from "../src/services/user.service.js";
import { createAdmin, loginAs, PASSWORD } from "./helpers.js";

const setup = async (quantity = 10) => {
  await createAdmin();
  const admin = await loginAs("admin@test.com");
  const { body } = await admin
    .post("/api/products")
    .send({ name: "Rice", sku: "RICE", price: 1000.5, quantity })
    .expect(201);

  return { admin, productId: body.product.id as string };
};

const staffAgent = async () => {
  const user = await createAdminUser({ name: "Ada", email: "ada@test.com", password: PASSWORD });
  await pool.query("UPDATE users SET role = 'staff' WHERE id = $1", [user.id]);
  return loginAs("ada@test.com");
};

const order = (productId: string, quantity: number) => ({ items: [{ productId, quantity }] });

const stockOf = async (productId: string) => {
  const result = await pool.query("SELECT quantity FROM products WHERE id = $1", [productId]);
  return result.rows[0].quantity as number;
};

describe("sales", () => {
  it("reduces stock and calculates the total", async () => {
    const { admin, productId } = await setup();

    const res = await admin.post("/api/sales").send(order(productId, 3)).expect(201);

    expect(res.body.sale.total).toBe("3001.50");
    expect(await stockOf(productId)).toBe(7);
  });

  it("saves nothing if any item fails", async () => {
    const { admin, productId } = await setup();
    const second = await admin
      .post("/api/products")
      .send({ name: "Beans", sku: "BEANS", price: 500, quantity: 1 })
      .expect(201);

    await admin
      .post("/api/sales")
      .send({
        items: [
          { productId, quantity: 2 },
          { productId: second.body.product.id, quantity: 5 },
        ],
      })
      .expect(409);

    expect(await stockOf(productId)).toBe(10);
    const sales = await admin.get("/api/sales").expect(200);
    expect(sales.body.total).toBe(0);
  });

  it("cannot sell the last item twice", async () => {
    const { admin, productId } = await setup(1);

    const results = await Promise.all([
      admin.post("/api/sales").send(order(productId, 1)),
      admin.post("/api/sales").send(order(productId, 1)),
    ]);

    expect(results.map((res) => res.status).sort()).toEqual([201, 409]);
    expect(await stockOf(productId)).toBe(0);
  });

  it("keeps the price at the time of sale", async () => {
    const { admin, productId } = await setup();
    const { body } = await admin.post("/api/sales").send(order(productId, 1)).expect(201);

    await admin.patch(`/api/products/${productId}`).send({ price: 2000 }).expect(200);
    const res = await admin.get(`/api/sales/${body.sale.id}`).expect(200);

    expect(res.body.sale.items[0].unitPrice).toBe("1000.50");
  });

  it("restores stock only once when voided", async () => {
    const { admin, productId } = await setup();
    const { body } = await admin.post("/api/sales").send(order(productId, 4)).expect(201);

    await admin.post(`/api/sales/${body.sale.id}/void`).expect(200);
    await admin.post(`/api/sales/${body.sale.id}/void`).expect(409);

    expect(await stockOf(productId)).toBe(10);
  });

  it("limits what staff can see and do", async () => {
    const { admin, productId } = await setup();
    const { body } = await admin.post("/api/sales").send(order(productId, 1)).expect(201);
    const staff = await staffAgent();

    await staff.get(`/api/sales/${body.sale.id}`).expect(404);
    await staff.post(`/api/sales/${body.sale.id}/void`).expect(403);

    const list = await staff.get("/api/sales").expect(200);
    expect(list.body.total).toBe(0);
  });
});