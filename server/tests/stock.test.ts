import { describe, expect, it } from "vitest";
import { pool } from "../src/db/db.js";
import { createAdminUser } from "../src/services/user.service.js";
import { createAdmin, loginAs, PASSWORD } from "./helpers.js";

const setup = async () => {
  await createAdmin();
  const admin = await loginAs("admin@test.com");
  const { body } = await admin
    .post("/api/products")
    .send({ name: "Rice", sku: "RICE", price: 1000, quantity: 10 })
    .expect(201);

  return { admin, id: body.product.id as string };
};

describe("stock history", () => {
  it("records every change", async () => {
    const { admin, id } = await setup();
    const url = `/api/products/${id}/stock`;

    await admin.post(url).send({ type: "restock", quantity: 5 }).expect(200);
    await admin.post(url).send({ type: "damage", quantity: 2, note: "Torn bag" }).expect(200);
    const sale = await admin
      .post("/api/sales")
      .send({ items: [{ productId: id, quantity: 3 }] })
      .expect(201);
    await admin.post(`/api/sales/${sale.body.sale.id}/void`).expect(200);

    const res = await admin.get(`/api/products/${id}/movements`).expect(200);
    const history = res.body.movements.map((m: { type: string; balance: number }) => [
      m.type,
      m.balance,
    ]);

    expect(history).toEqual([
      ["void", 13],
      ["sale", 10],
      ["damage", 13],
      ["restock", 15],
      ["opening", 10],
    ]);
  });

  it("never goes below zero", async () => {
    const { admin, id } = await setup();

    await admin
      .post(`/api/products/${id}/stock`)
      .send({ type: "damage", quantity: 11, note: "Flood" })
      .expect(409);
  });

  it("lets only admins correct stock", async () => {
    const { id } = await setup();
    const user = await createAdminUser({ name: "Ada", email: "ada@test.com", password: PASSWORD });
    await pool.query("UPDATE users SET role = 'staff' WHERE id = $1", [user.id]);
    const staff = await loginAs("ada@test.com");

    await staff
      .post(`/api/products/${id}/stock`)
      .send({ type: "correction", quantity: -5, note: "Recount" })
      .expect(403);
  });

  it("blocks direct quantity edits", async () => {
    const { admin, id } = await setup();

    await admin.patch(`/api/products/${id}`).send({ quantity: 999 }).expect(400);
  });
});