import { describe, expect, it, vi } from "vitest";
import { env } from "../src/config/env.js";
import { createAdmin, loginAs } from "./helpers.js";

const imageUrl = (name: string) =>
  `https://res.cloudinary.com/${env.cloudinaryCloudName}/image/upload/v1/inventory/products/${name}.jpg`;

const setup = async () => {
  // Stops the test from calling Cloudinary
  const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response("{}"));

  await createAdmin();
  const admin = await loginAs("admin@test.com");
  const { body } = await admin
    .post("/api/products")
    .send({ name: "Rice", sku: "RICE", price: 1000, imageUrl: imageUrl("old") })
    .expect(201);

  return { admin, id: body.product.id as string, fetchMock };
};

describe("image cleanup", () => {
  it("removes the image of a deleted product", async () => {
    const { admin, id, fetchMock } = await setup();

    await admin.delete(`/api/products/${id}`).expect(204);

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled(), { timeout: 10_000 });
    fetchMock.mockRestore();
  });

  it("removes a replaced image", async () => {
    const { admin, id, fetchMock } = await setup();

    await admin.patch(`/api/products/${id}`).send({ imageUrl: imageUrl("new") }).expect(200);

    await vi.waitFor(() => expect(fetchMock).toHaveBeenCalled(), { timeout: 10_000 });
    const body = fetchMock.mock.calls[0]![1]!.body as URLSearchParams;
    expect(body.get("public_id")).toBe("inventory/products/old");
    fetchMock.mockRestore();
  });
});