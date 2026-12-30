import { describe, expect, it } from "vitest";
import { pool } from "../src/db/db.js";
import { createAdminUser } from "../src/services/user.service.js";
import { createAdmin, loginAs, PASSWORD } from "./helpers.js";

const rice = { name: "Rice 5kg", sku: "rice-5", price: 8500.5, quantity: 20 };

const adminAgent = async () => {
  await createAdmin();
  return loginAs("admin@test.com");
};

const staffAgent = async () => {
  const user = await createAdminUser({ name: "Ada", email: "ada@test.com", password: PASSWORD });
  await pool.query("UPDATE users SET role = 'staff' WHERE id = $1", [user.id]);
  return loginAs("ada@test.com");
};

describe("products", () => {
  it("lets staff add and edit but not delete", async () => {
    const staff = await staffAgent();
    const { body } = await staff.post("/api/products").send(rice).expect(201);

    await staff.patch(`/api/products/${body.product.id}`).send({ name: "Rice" }).expect(200);
    await staff.delete(`/api/products/${body.product.id}`).expect(403);
  });

  it("rejects a duplicate SKU", async () => {
    const admin = await adminAgent();

    await admin.post("/api/products").send(rice).expect(201);
    await admin.post("/api/products").send(rice).expect(409);
  });

  it("rejects invalid values", async () => {
    const admin = await adminAgent();

    await admin.post("/api/products").send({ ...rice, price: -1 }).expect(400);
    await admin.post("/api/products").send({ ...rice, quantity: 1.5 }).expect(400);
  });

  it("changes only the fields sent", async () => {
    const admin = await adminAgent();
    const { body } = await admin
      .post("/api/products")
      .send({ ...rice, lowStockLevel: 9 })
      .expect(201);

    const res = await admin
      .patch(`/api/products/${body.product.id}`)
      .send({ price: 9000 })
      .expect(200);

    expect(res.body.product).toMatchObject({ price: "9000.00", quantity: 20, lowStockLevel: 9 });
  });

  it("searches and paginates", async () => {
    const admin = await adminAgent();
    await admin.post("/api/products").send(rice).expect(201);
    await admin.post("/api/products").send({ name: "Beans", sku: "beans-1", price: 4000 }).expect(201);

    const search = await admin.get("/api/products?search=rice").expect(200);
    const paged = await admin.get("/api/products?limit=1&page=2").expect(200);

    expect(search.body.total).toBe(1);
    expect(paged.body).toMatchObject({ total: 2, totalPages: 2 });
    expect(paged.body.products).toHaveLength(1);
  });

  it("hides deleted products and frees their SKU", async () => {
    const admin = await adminAgent();
    const { body } = await admin.post("/api/products").send(rice).expect(201);

    await admin.delete(`/api/products/${body.product.id}`).expect(204);
    await admin.get(`/api/products/${body.product.id}`).expect(404);
    await admin.post("/api/products").send(rice).expect(201);
  });

  it("lets only admins create categories", async () => {
    const admin = await adminAgent();
    const staff = await staffAgent();

    await staff.post("/api/categories").send({ name: "Grains" }).expect(403);
    await admin.post("/api/categories").send({ name: "Grains" }).expect(201);
    await admin.post("/api/categories").send({ name: "grains" }).expect(409);
  });
});