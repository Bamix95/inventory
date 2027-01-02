import request from "supertest";
import { describe, expect, it } from "vitest";
import app from "../src/app.js";
import { pool } from "../src/db/db.js";
import { createAdminUser } from "../src/services/user.service.js";
import { createAdmin, loginAs, PASSWORD } from "./helpers.js";

const credentials = { email: "admin@test.com", password: PASSWORD };
const rice = { name: "Rice", sku: "RICE", price: 1000, quantity: 10 };

const mobileLogin = async () => {
  await createAdmin();
  return request(app)
    .post("/api/auth/login")
    .set("x-client", "mobile")
    .send(credentials)
    .expect(200);
};

describe("mobile auth", () => {
  it("returns tokens instead of cookies", async () => {
    const res = await mobileLogin();

    expect(res.headers["set-cookie"]).toBeUndefined();
    await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${res.body.accessToken}`)
      .expect(200);
  });

  it("refreshes with a token from the body", async () => {
    const res = await mobileLogin();

    const next = await request(app)
      .post("/api/auth/refresh")
      .set("x-client", "mobile")
      .send({ refreshToken: res.body.refreshToken })
      .expect(200);

    expect(next.body.refreshToken).not.toBe(res.body.refreshToken);
  });

  it("ignores the web cookie in mobile mode", async () => {
    await createAdmin();
    const web = await loginAs(credentials.email);

    await web.post("/api/auth/refresh").set("x-client", "mobile").expect(401);
  });
});

describe("profile, cost price and payment", () => {
  it("updates the user's name", async () => {
    await createAdmin();
    const admin = await loginAs(credentials.email);

    const res = await admin.patch("/api/auth/me").send({ name: "Boss" }).expect(200);

    expect(res.body.user.name).toBe("Boss");
  });

  it("hides cost price from staff", async () => {
    await createAdmin();
    const admin = await loginAs(credentials.email);
    await admin.post("/api/products").send({ ...rice, costPrice: 700 }).expect(201);

    const user = await createAdminUser({ name: "Ada", email: "ada@test.com", password: PASSWORD });
    await pool.query("UPDATE users SET role = 'staff' WHERE id = $1", [user.id]);
    const staff = await loginAs("ada@test.com");

    const res = await staff.get("/api/products").expect(200);
    expect(res.body.products[0].costPrice).toBeUndefined();
    await staff
      .post("/api/products")
      .send({ ...rice, sku: "RICE-2", costPrice: 1 })
      .expect(403);
  });

  it("saves the payment method", async () => {
    await createAdmin();
    const admin = await loginAs(credentials.email);
    const { body } = await admin.post("/api/products").send(rice).expect(201);

    const res = await admin
      .post("/api/sales")
      .send({ paymentMethod: "transfer", items: [{ productId: body.product.id, quantity: 1 }] })
      .expect(201);

    expect(res.body.sale.paymentMethod).toBe("transfer");
  });
});